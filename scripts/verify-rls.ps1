$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Net.Http

$workspaceRoot = Split-Path -Parent $PSScriptRoot
$environmentFile = Join-Path $workspaceRoot ".env.local"

if (-not (Test-Path -LiteralPath $environmentFile)) {
  throw "No existe .env.local en la raiz del proyecto."
}

$environment = @{}
foreach ($line in Get-Content -LiteralPath $environmentFile) {
  if ($line -match '^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$' -and $line -notmatch '^\s*#') {
    $value = $matches[2].Trim()
    if ($value.Length -ge 2 -and $value[0] -eq $value[$value.Length - 1] -and $value[0] -in @('"', "'")) {
      $value = $value.Substring(1, $value.Length - 2)
    }
    $environment[$matches[1]] = $value
  }
}

$supabaseUrlValue = $environment["NEXT_PUBLIC_SUPABASE_URL"]
$publishableKey = $environment["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]

if (-not $supabaseUrlValue -or -not $publishableKey) {
  throw "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local."
}

try {
  $supabaseUri = [uri]$supabaseUrlValue
} catch {
  throw "NEXT_PUBLIC_SUPABASE_URL no es una URL valida. Usa la URL local mostrada por 'npx supabase status'."
}

if ($supabaseUri.Host -notin @("localhost", "127.0.0.1", "::1")) {
  throw "Por seguridad, este smoke test solo acepta Supabase local. Cambia .env.local a la URL local mostrada por 'npx supabase status'."
}

$script:supabaseBaseUrl = $supabaseUri.AbsoluteUri.TrimEnd("/")
$script:publishableKey = $publishableKey
$script:httpClient = [System.Net.Http.HttpClient]::new()

function Invoke-SupabaseRequest {
  param(
    [Parameter(Mandatory)][string]$Method,
    [Parameter(Mandatory)][string]$Path,
    [string]$AccessToken,
    [object]$Body,
    [string]$ContentType = "application/json",
    [hashtable]$Headers = @{}
  )

  $request = [System.Net.Http.HttpRequestMessage]::new(
    [System.Net.Http.HttpMethod]::new($Method),
    "$script:supabaseBaseUrl$Path"
  )
  $request.Headers.TryAddWithoutValidation("apikey", $script:publishableKey) | Out-Null

  if ($AccessToken) {
    $request.Headers.Authorization = [System.Net.Http.Headers.AuthenticationHeaderValue]::new(
      "Bearer",
      $AccessToken
    )
  }

  foreach ($headerName in $Headers.Keys) {
    $request.Headers.TryAddWithoutValidation($headerName, [string]$Headers[$headerName]) | Out-Null
  }

  if ($null -ne $Body) {
    if ($Body -is [byte[]]) {
      $content = [System.Net.Http.ByteArrayContent]::new($Body)
      $content.Headers.ContentType = [System.Net.Http.Headers.MediaTypeHeaderValue]::new($ContentType)
    } else {
      $jsonBody = ConvertTo-Json -InputObject $Body -Depth 20 -Compress
      $content = [System.Net.Http.StringContent]::new(
        $jsonBody,
        [System.Text.Encoding]::UTF8,
        $ContentType
      )
    }

    $request.Content = $content
  }

  $response = $script:httpClient.SendAsync($request).GetAwaiter().GetResult()
  try {
    $responseBytes = $response.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult()
    $responseType = $response.Content.Headers.ContentType.MediaType
    $responseBody = $responseBytes

    if ($responseType -eq "application/json" -or $responseType -like "*+json") {
      $responseText = [System.Text.Encoding]::UTF8.GetString($responseBytes)
      if ($responseText) {
        $responseBody = ConvertFrom-Json -InputObject $responseText
      } else {
        $responseBody = $null
      }
    }

    return [pscustomobject]@{
      StatusCode = [int]$response.StatusCode
      Body = $responseBody
    }
  } finally {
    $response.Dispose()
    $request.Dispose()
  }
}

function Get-TestUser {
  param([Parameter(Mandatory)][string]$Label)

  $email = (Read-Host "Email del usuario $Label").Trim()
  $securePassword = Read-Host "Contrasena del usuario $Label" -AsSecureString
  $password = [System.Net.NetworkCredential]::new("", $securePassword).Password

  try {
    $login = Invoke-SupabaseRequest -Method "POST" `
      -Path "/auth/v1/token?grant_type=password" `
      -Body @{ email = $email; password = $password }
  } finally {
    $password = $null
    $securePassword.Dispose()
  }

  if ($login.StatusCode -ne 200 -or -not $login.Body.access_token -or -not $login.Body.user.id) {
    $authError = $login.Body.msg
    if (-not $authError) { $authError = $login.Body.message }
    if (-not $authError) { $authError = $login.Body.error_description }
    if (-not $authError) { $authError = "Verifica email, contrasena y confirmacion del usuario local." }
    throw "No se pudo iniciar sesion con el usuario $Label (HTTP $($login.StatusCode)): $authError"
  }

  $accessToken = [string]$login.Body.access_token
  $userId = [string]$login.Body.user.id

  $bootstrap = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/ensure_user_workspace" `
    -AccessToken $accessToken `
    -Body @{}

  if ($bootstrap.StatusCode -ne 200) {
    throw "No se pudo inicializar el Workspace local del usuario $Label (HTTP $($bootstrap.StatusCode)). Aplica las migraciones pendientes."
  }

  $memberships = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/workspace_members?select=workspace_id,created_at&user_id=eq.$userId&order=created_at.asc" `
    -AccessToken $accessToken

  $membershipRows = @($memberships.Body)
  if ($memberships.StatusCode -ne 200 -or $membershipRows.Count -eq 0) {
    throw "El usuario $Label no puede leer su Workspace membership local (HTTP $($memberships.StatusCode))."
  }

  return [pscustomobject]@{
    Id = $userId
    Token = $accessToken
    WorkspaceId = [string]$membershipRows[0].workspace_id
  }
}

function Assert-HttpSuccess {
  param([Parameter(Mandatory)]$Response, [Parameter(Mandatory)][string]$Description)
  if ($Response.StatusCode -lt 200 -or $Response.StatusCode -ge 300) {
    throw "$Description fallo con HTTP $($Response.StatusCode)."
  }
}

function Assert-HttpDenied {
  param([Parameter(Mandatory)]$Response, [Parameter(Mandatory)][string]$Description)
  if ($Response.StatusCode -lt 400) {
    throw "$Description debia ser denegado, pero respondio HTTP $($Response.StatusCode)."
  }
  Write-Host "PASS: $Description fue denegado (HTTP $($Response.StatusCode))."
}

try {
  Write-Host "Este smoke test crea un Project, Asset, Version y objeto de Storage de prueba en Supabase local."
  $userA = Get-TestUser -Label "A (propietario de los datos)"
  $userB = Get-TestUser -Label "B (usuario de otro Workspace)"
  $stamp = [guid]::NewGuid().ToString("N")

  $workspaceMembersResponse = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/workspace_members?select=user_id&workspace_id=eq.$($userA.WorkspaceId)" `
    -AccessToken $userA.Token
  Assert-HttpSuccess -Response $workspaceMembersResponse -Description "La lectura de miembros del Workspace local"
  $workspacePeerRows = @($workspaceMembersResponse.Body | Where-Object { $_.user_id -ne $userA.Id } | Select-Object -First 1)
  $workspacePeerId = if ($workspacePeerRows.Count -gt 0) { [string]$workspacePeerRows[0].user_id } else { $null }
  $projectAssignments = @()
  if ($workspacePeerId) { $projectAssignments += @{ userId = [string]$workspacePeerId; role = "reviewer" } }

  $foreignMemberProject = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/create_project_with_members" `
    -AccessToken $userA.Token `
    -Body @{
      p_name = "Rejected foreign member $stamp"
      p_description = $null
      p_category = "campaign"
      p_due_date = $null
      p_member_assignments = @(@{ userId = $userB.Id; role = "reviewer" })
    }
  Assert-HttpDenied -Response $foreignMemberProject -Description "La asignacion de un ProjectMember de otro Workspace"

  $projectResponse = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/create_project_with_members" `
    -AccessToken $userA.Token `
    -Body @{
      p_name = "RLS verification $stamp"
      p_description = "Project created by the local RLS smoke test"
      p_category = "campaign"
      p_due_date = $null
      p_member_assignments = @($projectAssignments)
    }
  Assert-HttpSuccess -Response $projectResponse -Description "User A crea su Project local"
  $projectId = [string]$projectResponse.Body
  if (-not $projectId) { throw "La creación del Project no devolvió su ID." }
  Write-Host "PASS: User A creo un Project en su Workspace."

  $creatorMembership = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/project_members?select=user_id&project_id=eq.$projectId&user_id=eq.$($userA.Id)" `
    -AccessToken $userA.Token
  Assert-HttpSuccess -Response $creatorMembership -Description "La membership del creador"
  if (@($creatorMembership.Body).Count -ne 1) {
    throw "FALLO: el creador no quedo asociado al Project."
  }
  Write-Host "PASS: el creador queda asociado como miembro del Project."
  $savedProjectMembers = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/project_members?select=user_id,role&project_id=eq.$projectId" `
    -AccessToken $userA.Token
  Assert-HttpSuccess -Response $savedProjectMembers -Description "La lectura de ProjectMembers persistidos"
  if ($workspacePeerId -and -not (@($savedProjectMembers.Body | Where-Object { $_.user_id -eq $workspacePeerId -and $_.role -eq "reviewer" }).Count -eq 1)) {
    throw "FALLO: el ProjectMember del Workspace no persistio con el rol elegido."
  }
  if (-not $workspacePeerId) { Write-Host "INFO: no hay otro miembro en el Workspace; se omite la asignacion valida de ProjectMember." }

  if ($workspacePeerId) {
    $updateProjectMembers = Invoke-SupabaseRequest -Method "POST" `
      -Path "/rest/v1/rpc/update_project_with_members" `
      -AccessToken $userA.Token `
      -Body @{
        p_project_id = $projectId
        p_name = "RLS verification $stamp"
        p_description = "Project created by the local RLS smoke test"
        p_category = "campaign"
        p_due_date = $null
        p_member_assignments = @($projectAssignments)
      }
    Assert-HttpSuccess -Response $updateProjectMembers -Description "La actualizacion de ProjectMembers"
  }

  $ownProjectRead = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/projects?select=id&id=eq.$projectId" `
    -AccessToken $userA.Token
  Assert-HttpSuccess -Response $ownProjectRead -Description "User A lee su Project"
  if (@($ownProjectRead.Body).Count -ne 1) {
    throw "FALLO: User A no pudo leer el Project de su Workspace."
  }
  Write-Host "PASS: User A puede leer su Project."

  $foreignProjectRead = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/projects?select=id&id=eq.$projectId" `
    -AccessToken $userB.Token
  Assert-HttpSuccess -Response $foreignProjectRead -Description "La lectura directa de Projects responde"
  if (@($foreignProjectRead.Body).Count -ne 0) {
    throw "FALLO: User B pudo leer el Project de User A."
  }
  Write-Host "PASS: User B no puede leer el Project de User A por la API REST."

  $foreignProjectUpdate = Invoke-SupabaseRequest -Method "PATCH" `
    -Path "/rest/v1/projects?id=eq.$projectId" `
    -AccessToken $userB.Token `
    -Headers @{ Prefer = "return=representation" } `
    -Body @{ name = "Unauthorized update $stamp" }
  if (@($foreignProjectUpdate.Body).Count -ne 0) {
    throw "FALLO: User B pudo modificar el Project de User A."
  }
  Write-Host "PASS: User B no puede modificar el Project de User A."

  $foreignProjectInsert = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/projects" `
    -AccessToken $userB.Token `
    -Body @{
      workspace_id = $userA.WorkspaceId
      name = "Unauthorized RLS verification $stamp"
      created_by = $userB.Id
    }
  Assert-HttpDenied -Response $foreignProjectInsert -Description "La creacion de un Project en el Workspace ajeno"

  $assetId = [guid]::NewGuid().ToString()
  $fileName = "rls-check.png"
  $storagePath = "workspace/$($userA.WorkspaceId)/project/$projectId/asset/$assetId/v1/$fileName"
  $pngBytes = [Convert]::FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/8y8AAAAASUVORK5CYII=")
  $directAssetInsert = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/assets" `
    -AccessToken $userA.Token `
    -Body @{ id = $assetId; project_id = $projectId; name = "RLS test asset"; created_by = $userA.Id }
  Assert-HttpDenied -Response $directAssetInsert -Description "La creacion directa de un Asset sin archivo"

  $uploadResponse = Invoke-SupabaseRequest -Method "POST" `
    -Path "/storage/v1/object/frame-assets/$storagePath" `
    -AccessToken $userA.Token `
    -ContentType "image/png" `
    -Body $pngBytes
  Assert-HttpSuccess -Response $uploadResponse -Description "User A sube un archivo a su Asset"

  $assetResponse = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/create_asset_with_initial_version" `
    -AccessToken $userA.Token `
    -Body @{
      p_project_id = $projectId
      p_asset_id = $assetId
      p_name = "RLS test asset"
      p_description = "Created by local RLS smoke test"
      p_category = "campaign"
      p_file_name = $fileName
      p_storage_path = $storagePath
      p_mime_type = "image/png"
      p_file_size = $pngBytes.Length
      p_width = 1
      p_height = 1
    }
  Assert-HttpSuccess -Response $assetResponse -Description "User A crea Asset y Version v1 en una operacion"
  Write-Host "PASS: Asset, Version v1 y current_version se crean juntos despues del upload."

  $foreignAssetReviewer = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/set_asset_reviewers" `
    -AccessToken $userA.Token `
    -Body @{ p_asset_id = $assetId; p_user_ids = @($userB.Id) }
  Assert-HttpDenied -Response $foreignAssetReviewer -Description "La asignacion de un AssetReviewer de otro Workspace"
  $ownAssetReviewer = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/set_asset_reviewers" `
    -AccessToken $userA.Token `
    -Body @{ p_asset_id = $assetId; p_user_ids = @($userA.Id) }
  Assert-HttpSuccess -Response $ownAssetReviewer -Description "User A asigna un Reviewer de su Workspace"
  $savedAssetReviewer = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/asset_reviewers?select=user_id&asset_id=eq.$assetId&user_id=eq.$($userA.Id)" `
    -AccessToken $userA.Token
  if (@($savedAssetReviewer.Body).Count -ne 1) { throw "FALLO: el AssetReviewer no persistio." }
  Write-Host "PASS: AssetReviewers del Workspace persisten y los usuarios externos son rechazados."

  $versionResponse = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/asset_versions?select=id,version_number,file_size,width,height&asset_id=eq.$assetId" `
    -AccessToken $userA.Token
  Assert-HttpSuccess -Response $versionResponse -Description "La lectura de metadata de la Version inicial"
  $versionRow = @($versionResponse.Body)[0]
  if (-not $versionRow -or $versionRow.version_number -ne 1 -or $versionRow.file_size -ne $pngBytes.Length -or $versionRow.width -ne 1 -or $versionRow.height -ne 1) {
    throw "FALLO: la metadata de la imagen no coincide con el archivo de prueba."
  }
  Write-Host "PASS: Version v1 guarda tamaño y dimensiones del archivo subido."
  $versionId = [string]$versionRow.id
  $assetCurrentVersion = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/assets?select=status,current_version_id&id=eq.$assetId" `
    -AccessToken $userA.Token
  $assetRow = @($assetCurrentVersion.Body)[0]
  if (-not $assetRow -or $assetRow.status -ne "draft" -or $assetRow.current_version_id -ne $versionId) {
    throw "FALLO: el Asset no quedó en DRAFT con su Version v1 actual."
  }

  $foreignVersionRead = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/asset_versions?select=id&id=eq.$versionId" `
    -AccessToken $userB.Token
  Assert-HttpSuccess -Response $foreignVersionRead -Description "La lectura directa de Versions responde"
  if (@($foreignVersionRead.Body).Count -ne 0) {
    throw "FALLO: User B pudo leer la Version de User A."
  }
  Write-Host "PASS: User B no puede leer la Version de User A."

  $sendV1ForReview = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/submit_asset_for_review" `
    -AccessToken $userA.Token `
    -Body @{ p_asset_id = $assetId }
  Assert-HttpSuccess -Response $sendV1ForReview -Description "User A envia v1 a revision antes de dejar feedback"

  $directAnnotationInsert = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/annotations" `
    -AccessToken $userA.Token `
    -Headers @{ Prefer = "return=representation" } `
    -Body @{
      id = [guid]::NewGuid().ToString()
      asset_id = $assetId
      version_id = $versionId
      created_by = $userA.Id
      x = 0.5
      y = 0.5
    }
  Assert-HttpDenied -Response $directAnnotationInsert -Description "La creacion directa de una Annotation"

  $annotationResponse = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/create_annotation_with_comment" `
    -AccessToken $userA.Token `
    -Body @{
      p_asset_id = $assetId
      p_version_id = $versionId
      p_x = 0.5
      p_y = 0.5
      p_body = "RLS verification comment"
    }
  Assert-HttpSuccess -Response $annotationResponse -Description "User A crea Annotation y comentario inicial juntos"
  $annotationId = [string]$annotationResponse.Body
  $commentRows = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/annotation_comments?select=id&annotation_id=eq.$annotationId" `
    -AccessToken $userA.Token
  Assert-HttpSuccess -Response $commentRows -Description "La lectura del comentario inicial creado"
  $commentId = [string](@($commentRows.Body)[0].id)
  if (-not $annotationId -or -not $commentId) { throw "FALLO: no se devolvieron la Annotation y el comentario inicial." }
  $replyResponse = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/add_annotation_comment" `
    -AccessToken $userA.Token `
    -Body @{ p_annotation_id = $annotationId; p_body = "RLS verification reply" }
  Assert-HttpSuccess -Response $replyResponse -Description "User A responde dentro del thread"
  $threadCounts = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/annotations?select=id&id=eq.$annotationId" `
    -AccessToken $userA.Token
  $threadComments = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/annotation_comments?select=id&annotation_id=eq.$annotationId" `
    -AccessToken $userA.Token
  if (@($threadCounts.Body).Count -ne 1 -or @($threadComments.Body).Count -ne 2) {
    throw "FALLO: la respuesta debe agregarse al thread sin crear otro pin."
  }
  $afterFeedbackState = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/assets?select=status&id=eq.$assetId" `
    -AccessToken $userA.Token
  if (@($afterFeedbackState.Body)[0].status -ne "in_review") {
    throw "FALLO: la primera Annotation no inicio la revision del Asset."
  }
  Write-Host "PASS: crear feedback inicia IN_REVIEW; las respuestas permanecen en el mismo thread."

  $directCommentInsert = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/annotation_comments" `
    -AccessToken $userA.Token `
    -Body @{ annotation_id = $annotationId; author_id = $userA.Id; body = "Direct insert must be denied" }
  Assert-HttpDenied -Response $directCommentInsert -Description "La creacion directa de un Comment"

  $directAnnotationStatusUpdate = Invoke-SupabaseRequest -Method "PATCH" `
    -Path "/rest/v1/annotations?id=eq.$annotationId" `
    -AccessToken $userA.Token `
    -Headers @{ Prefer = "return=representation" } `
    -Body @{ status = "resolved" }
  Assert-HttpDenied -Response $directAnnotationStatusUpdate -Description "La mutacion directa del estado Annotation"

  $resolveAnnotation = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/set_annotation_status" `
    -AccessToken $userA.Token `
    -Body @{ p_annotation_id = $annotationId; p_status = "resolved" }
  Assert-HttpSuccess -Response $resolveAnnotation -Description "La transicion controlada de Annotation a resuelta"
  $reopenAnnotation = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/set_annotation_status" `
    -AccessToken $userA.Token `
    -Body @{ p_annotation_id = $annotationId; p_status = "open" }
  Assert-HttpSuccess -Response $reopenAnnotation -Description "La reapertura controlada de Annotation"

  $versionTwoPath = "workspace/$($userA.WorkspaceId)/project/$projectId/asset/$assetId/v2/rls-check-v2.png"
  $versionTwoUpload = Invoke-SupabaseRequest -Method "POST" `
    -Path "/storage/v1/object/frame-assets/$versionTwoPath" `
    -AccessToken $userA.Token `
    -ContentType "image/png" `
    -Body $pngBytes
  Assert-HttpSuccess -Response $versionTwoUpload -Description "User A sube el archivo de la Version v2"
  $versionTwoCreate = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/create_asset_version" `
    -AccessToken $userA.Token `
    -Body @{
      p_asset_id = $assetId
      p_expected_version_number = 2
      p_file_name = "rls-check-v2.png"
      p_storage_path = $versionTwoPath
      p_mime_type = "image/png"
      p_file_size = $pngBytes.Length
      p_width = 1
      p_height = 1
      p_version_note = "Versioning smoke test"
    }
  Assert-HttpSuccess -Response $versionTwoCreate -Description "La creacion segura de Version v2"
  $versionsAfterUpload = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/asset_versions?select=id,version_number,version_note&asset_id=eq.$assetId&order=version_number.asc" `
    -AccessToken $userA.Token
  Assert-HttpSuccess -Response $versionsAfterUpload -Description "La lectura del historial de versiones"
  $versionRows = @($versionsAfterUpload.Body)
  if ($versionRows.Count -ne 2 -or $versionRows[0].version_number -ne 1 -or $versionRows[1].version_number -ne 2 -or $versionRows[1].version_note -ne "Versioning smoke test") {
    throw "FALLO: el historial no conservó v1 y v2 con su nota."
  }
  $versionTwoId = [string]$versionRows[1].id
  $newAssetStateResponse = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/assets?select=status,current_version_id&id=eq.$assetId" `
    -AccessToken $userA.Token
  $newAssetState = @($newAssetStateResponse.Body)[0]
  if (-not $newAssetState -or $newAssetState.status -ne "draft" -or $newAssetState.current_version_id -ne $versionTwoId) {
    throw "FALLO: la Version v2 no quedó como current_version en DRAFT."
  }
  $switchToOldVersion = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/set_asset_current_version" `
    -AccessToken $userA.Token `
    -Body @{ p_asset_id = $assetId; p_version_id = $versionId }
  Assert-HttpDenied -Response $switchToOldVersion -Description "El cambio directo del Asset a una Version historica"
  $annotationsByVersion = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/annotations?select=id,version_id&asset_id=eq.$assetId" `
    -AccessToken $userA.Token
  $annotationRows = @($annotationsByVersion.Body)
  if ($annotationRows.Count -ne 1 -or $annotationRows[0].version_id -ne $versionId) {
    throw "FALLO: la Annotation de v1 se copió o perdió al crear v2."
  }
  Write-Host "PASS: v2 se crea como DRAFT; v1 y sus Annotations permanecen intactas."

  $versionActivity = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/activity_events?select=type,version_id&asset_id=eq.$assetId&type=eq.version_uploaded&version_id=eq.$versionTwoId" `
    -AccessToken $userA.Token
  Assert-HttpSuccess -Response $versionActivity -Description "La lectura de actividad de Version v2"
  if (@($versionActivity.Body).Count -ne 1) { throw "FALLO: no se registró version_uploaded." }

  $directAnnotationStatusUpdate = Invoke-SupabaseRequest -Method "PATCH" `
    -Path "/rest/v1/annotations?id=eq.$annotationId" `
    -AccessToken $userA.Token `
    -Headers @{ Prefer = "return=representation" } `
    -Body @{ status = "resolved" }
  Assert-HttpDenied -Response $directAnnotationStatusUpdate -Description "La mutacion directa del estado Annotation"

  $directAssetStatusUpdate = Invoke-SupabaseRequest -Method "PATCH" `
    -Path "/rest/v1/assets?id=eq.$assetId" `
    -AccessToken $userA.Token `
    -Headers @{ Prefer = "return=representation" } `
    -Body @{ status = "approved" }
  Assert-HttpDenied -Response $directAssetStatusUpdate -Description "La mutacion directa del estado Asset"

  $submitForReview = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/submit_asset_for_review" `
    -AccessToken $userA.Token `
    -Body @{ p_asset_id = $assetId }
  Assert-HttpSuccess -Response $submitForReview -Description "La transicion controlada a revision"
  $reviewActivity = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/activity_events?select=type,version_id&asset_id=eq.$assetId&type=eq.asset_sent_for_review&version_id=eq.$versionTwoId" `
    -AccessToken $userA.Token
  Assert-HttpSuccess -Response $reviewActivity -Description "La lectura de actividad de envio a revision"
  if (@($reviewActivity.Body).Count -ne 1) { throw "FALLO: no se registró asset_sent_for_review." }
  Write-Host "PASS: enviar v2 a revisión es explícito y genera su ActivityEvent."

  $assetRead = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/assets?select=id&id=eq.$assetId" `
    -AccessToken $userB.Token
  Assert-HttpSuccess -Response $assetRead -Description "La lectura directa de Assets responde"
  if (@($assetRead.Body).Count -ne 0) {
    throw "FALLO: User B pudo leer el Asset de User A."
  }
  Write-Host "PASS: User B no puede leer el Asset de User A."

  $annotationRead = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/annotations?select=id&id=eq.$annotationId" `
    -AccessToken $userB.Token
  Assert-HttpSuccess -Response $annotationRead -Description "La lectura directa de Annotations responde"
  if (@($annotationRead.Body).Count -ne 0) {
    throw "FALLO: User B pudo leer la Annotation de User A."
  }
  Write-Host "PASS: User B no puede leer la Annotation de User A."

  $commentRead = Invoke-SupabaseRequest -Method "GET" `
    -Path "/rest/v1/annotation_comments?select=id&id=eq.$commentId" `
    -AccessToken $userB.Token
  Assert-HttpSuccess -Response $commentRead -Description "La lectura directa de Comments responde"
  if (@($commentRead.Body).Count -ne 0) {
    throw "FALLO: User B pudo leer el Comment de User A."
  }
  Write-Host "PASS: User B no puede leer el Comment de User A."

  $ownFileRead = Invoke-SupabaseRequest -Method "GET" `
    -Path "/storage/v1/object/authenticated/frame-assets/$storagePath" `
    -AccessToken $userA.Token
  Assert-HttpSuccess -Response $ownFileRead -Description "User A descarga su objeto privado"
  Write-Host "PASS: User A puede descargar su objeto privado."

  $ownVersionTwoFileRead = Invoke-SupabaseRequest -Method "GET" `
    -Path "/storage/v1/object/authenticated/frame-assets/$versionTwoPath" `
    -AccessToken $userA.Token
  Assert-HttpSuccess -Response $ownVersionTwoFileRead -Description "User A descarga el archivo de Version v2"

  $foreignFileRead = Invoke-SupabaseRequest -Method "GET" `
    -Path "/storage/v1/object/authenticated/frame-assets/$storagePath" `
    -AccessToken $userB.Token
  Assert-HttpDenied -Response $foreignFileRead -Description "La descarga del objeto privado por User B"

  $foreignOverwrite = Invoke-SupabaseRequest -Method "POST" `
    -Path "/storage/v1/object/frame-assets/$storagePath" `
    -AccessToken $userB.Token `
    -Headers @{ "x-upsert" = "true" } `
    -ContentType "image/png" `
    -Body $pngBytes
  Assert-HttpDenied -Response $foreignOverwrite -Description "El overwrite del objeto privado por User B"

  $directProjectStatusUpdate = Invoke-SupabaseRequest -Method "PATCH" `
    -Path "/rest/v1/projects?id=eq.$projectId" `
    -AccessToken $userA.Token `
    -Headers @{ Prefer = "return=representation" } `
    -Body @{ status = "completed" }
  Assert-HttpDenied -Response $directProjectStatusUpdate -Description "El cambio directo del estado Project"

  foreach ($targetStatus in @("completed", "archived")) {
    $transitionResponse = Invoke-SupabaseRequest -Method "POST" `
      -Path "/rest/v1/rpc/transition_project_status" `
      -AccessToken $userA.Token `
      -Body @{ p_project_id = $projectId; p_target_status = $targetStatus }
    Assert-HttpSuccess -Response $transitionResponse -Description "La transicion permitida a $targetStatus"
    Write-Host "PASS: Project transiciono a $targetStatus mediante la funcion autorizada."
  }

  $invalidProjectTransition = Invoke-SupabaseRequest -Method "POST" `
    -Path "/rest/v1/rpc/transition_project_status" `
    -AccessToken $userA.Token `
    -Body @{ p_project_id = $projectId; p_target_status = "completed" }
  Assert-HttpDenied -Response $invalidProjectTransition -Description "La transicion desde ARCHIVED"

  Write-Host "RLS, versionado y Project smoke test completado. Los datos de prueba quedan en la base local. Project: $projectId; Asset: $assetId."
} finally {
  $script:httpClient.Dispose()
}
