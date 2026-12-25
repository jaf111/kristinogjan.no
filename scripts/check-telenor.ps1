# Sjekker om Telenors Nettvern Pluss-filter blokkerer domenene.
# Bruk:  powershell -ExecutionPolicy Bypass -File scripts\check-telenor.ps1
#
# Skriptet spor Telenors filtrerende DNS-servere direkte, uavhengig av hvilke
# DNS-innstillinger PC-en har. Serverne svarer bare kunder paa Telenors nett,
# saa paa andre nett sier skriptet fra om at testen ikke kan kjores der.
# (Skrevet uten ae/oe/aa fordi Windows PowerShell 5.1 leser skript uten BOM som ANSI.)

$servers = @('148.122.16.252', '148.122.164.252')   # nvpluss1/2.ti.telenor.net
$domains = @('kristinogjan.no', 'www.kristinogjan.no', 'kristinogjan.online')
$control = 'vg.no'
$blockMarker = 'nettvernpluss'
$blockIp = '148.123.15.2'

function Get-Answer($name, $server) {
  try {
    $r = Resolve-DnsName $name -Type A -Server $server -DnsOnly -QuickTimeout -ErrorAction Stop
    return ($r | ForEach-Object { "$($_.NameHost) $($_.IPAddress)" }) -join ' '
  } catch {
    return $null
  }
}

$blocked = 0; $open = 0; $reachable = 0

foreach ($s in $servers) {
  # Kontroll: svarer Telenors server i det hele tatt fra dette nettet?
  if (-not (Get-Answer $control $s)) {
    Write-Host "$s  svarer ikke fra dette nettet"
    continue
  }
  $reachable++
  foreach ($d in $domains) {
    $a = Get-Answer $d $s
    if ($a -and ($a -match $blockMarker -or $a -match [regex]::Escape($blockIp))) {
      $blocked++
      Write-Host ("{0}  {1,-22} BLOKKERT" -f $s, $d)
    } elseif ($a) {
      $open++
      Write-Host ("{0}  {1,-22} aapen" -f $s, $d)
    } else {
      Write-Host ("{0}  {1,-22} tomt svar" -f $s, $d)
    }
  }
}

Write-Host ''
if ($reachable -eq 0) {
  Write-Host 'KAN IKKE TESTE HER: Telenors filterservere svarer ikke fra dette nettet.'
  Write-Host 'Kjor skriptet paa et Telenor-nett, for eksempel hjemme eller via Telenor-mobilen som hotspot.'
  exit 2
} elseif ($blocked -gt 0) {
  Write-Host "FORTSATT BLOKKERT av Nettvern Pluss ($blocked av $($blocked + $open) oppslag)."
  exit 1
} else {
  Write-Host 'IKKE BLOKKERT LENGER. Adressen kan deles med gjestene.'
  exit 0
}
