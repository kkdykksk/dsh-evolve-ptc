# Deep PTC desktop notice: one small window at the bottom right of the screen, answered in place.
# It shows one question at a time; several cards and several questions are pages of the same window.
# ASCII only: Windows PowerShell 5.1 reads a script without BOM in the system code page. Every text the
# user sees arrives as JSON from lib/notify.mjs.
#
# stdin:  one JSON object per line
#   {"op":"show","id","kicker","title","subtitle","tone","blocks","note","fields","buttons","labels","app"}
#   {"op":"close","id"}  {"op":"error","id","text"}  {"op":"sound","path"}  {"op":"exit"}
# stdout: one JSON object per line
#   {"event":"ready"}  {"event":"submit","id","button","values"}  {"event":"hide","id"}  {"event":"open","id"}
# The notices never take the keyboard focus when they appear.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase
$utf8 = New-Object System.Text.UTF8Encoding $false
$reader = New-Object System.IO.StreamReader ([Console]::OpenStandardInput()), $utf8
$writer = New-Object System.IO.StreamWriter ([Console]::OpenStandardOutput()), $utf8
$writer.AutoFlush = $true
function Send($message) { $writer.WriteLine((ConvertTo-Json $message -Compress -Depth 8)) }

# ---- Look ------------------------------------------------------------------------------------
$dark = $true
try { $dark = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize').AppsUseLightTheme -eq 0 } catch { }
if ($dark) {
  $C = @{ card='#FF1E1F24'; line='#2BFFFFFF'; text='#FFF2F3F5'; muted='#FF9DA1AB'; soft='#12FFFFFF'; hover='#1EFFFFFF'; accent='#FF5B7BFF'; accentSoft='#2E5B7BFF'; accentText='#FFB9C6FF'; danger='#FFFF6B6B'; warn='#FFF2B84B'; good='#FF4CC38A'; field='#14FFFFFF' }
} else {
  $C = @{ card='#FFFFFFFF'; line='#1A000000'; text='#FF1B1D22'; muted='#FF6B7080'; soft='#08000000'; hover='#10000000'; accent='#FF4D6BFE'; accentSoft='#164D6BFE'; accentText='#FF2F48C9'; danger='#FFD93B3B'; warn='#FFB7791F'; good='#FF1F9D63'; field='#06000000' }
}
$converter = New-Object System.Windows.Media.BrushConverter
$brushes = @{}
function Brush([string]$name) {
  if (-not $brushes.ContainsKey($name)) { $b = $converter.ConvertFromString($C[$name]); $b.Freeze(); $brushes[$name] = $b }
  $brushes[$name]
}
function ToneBrush([string]$tone) {
  switch ($tone) { 'success' { Brush 'good' } 'warn' { Brush 'warn' } 'danger' { Brush 'danger' } default { Brush 'accent' } }
}
$fontName = 'Segoe UI Variable Text, Segoe UI, Microsoft YaHei UI, Microsoft YaHei'
$styles = [Windows.Markup.XamlReader]::Parse(@"
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <Style x:Key="Button" TargetType="Button">
    <Setter Property="Foreground" Value="$($C.text)"/><Setter Property="Background" Value="$($C.soft)"/><Setter Property="Cursor" Value="Hand"/>
    <Setter Property="FontSize" Value="12"/><Setter Property="Padding" Value="12,5"/><Setter Property="FocusVisualStyle" Value="{x:Null}"/>
    <Setter Property="Template"><Setter.Value><ControlTemplate TargetType="Button">
      <Grid>
        <Border CornerRadius="9" Background="{TemplateBinding Background}"/>
        <Border x:Name="over" CornerRadius="9" Background="$($C.hover)" BorderThickness="1" BorderBrush="Transparent" Opacity="0"/>
        <ContentPresenter Margin="{TemplateBinding Padding}" HorizontalAlignment="Center" VerticalAlignment="Center"/>
      </Grid>
      <ControlTemplate.Triggers>
        <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="over" Property="Opacity" Value="1"/></Trigger>
        <Trigger Property="IsKeyboardFocused" Value="True"><Setter TargetName="over" Property="Opacity" Value="1"/><Setter TargetName="over" Property="BorderBrush" Value="$($C.accent)"/></Trigger>
        <Trigger Property="IsEnabled" Value="False"><Setter Property="Opacity" Value="0.45"/></Trigger>
      </ControlTemplate.Triggers>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
  <Style x:Key="Primary" TargetType="Button" BasedOn="{StaticResource Button}"><Setter Property="Background" Value="$($C.accent)"/><Setter Property="Foreground" Value="White"/><Setter Property="FontWeight" Value="SemiBold"/></Style>
  <Style x:Key="Danger" TargetType="Button" BasedOn="{StaticResource Button}"><Setter Property="Foreground" Value="$($C.danger)"/></Style>
  <Style x:Key="Quiet" TargetType="Button" BasedOn="{StaticResource Button}"><Setter Property="Background" Value="Transparent"/><Setter Property="Foreground" Value="$($C.muted)"/><Setter Property="Padding" Value="6,4"/><Setter Property="FontSize" Value="11.5"/></Style>
  <Style x:Key="Option" TargetType="ToggleButton">
    <Setter Property="Foreground" Value="$($C.text)"/><Setter Property="Cursor" Value="Hand"/><Setter Property="FontSize" Value="13"/><Setter Property="FocusVisualStyle" Value="{x:Null}"/>
    <Setter Property="Template"><Setter.Value><ControlTemplate TargetType="ToggleButton">
      <Border x:Name="box" CornerRadius="8" Background="$($C.soft)" BorderBrush="Transparent" BorderThickness="1" Padding="9,5">
        <Grid><Grid.ColumnDefinitions><ColumnDefinition Width="Auto"/><ColumnDefinition Width="*"/></Grid.ColumnDefinitions>
          <Border x:Name="ring" Width="14" Height="14" CornerRadius="{TemplateBinding Tag}" BorderThickness="1.3" BorderBrush="$($C.muted)" VerticalAlignment="Top" Margin="0,2,8,0">
            <Path x:Name="mark" Data="M2.4,5.6 L4.7,7.9 L8.8,3.1" Stroke="White" StrokeThickness="1.7" StrokeStartLineCap="Round" StrokeEndLineCap="Round" StrokeLineJoin="Round" Opacity="0"/>
          </Border>
          <ContentPresenter Grid.Column="1"/>
        </Grid>
      </Border>
      <ControlTemplate.Triggers>
        <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="box" Property="Background" Value="$($C.hover)"/></Trigger>
        <Trigger Property="IsKeyboardFocused" Value="True"><Setter TargetName="box" Property="BorderBrush" Value="$($C.accent)"/></Trigger>
        <Trigger Property="IsChecked" Value="True">
          <Setter TargetName="box" Property="Background" Value="$($C.accentSoft)"/><Setter TargetName="box" Property="BorderBrush" Value="$($C.accent)"/>
          <Setter TargetName="ring" Property="Background" Value="$($C.accent)"/><Setter TargetName="ring" Property="BorderBrush" Value="$($C.accent)"/><Setter TargetName="mark" Property="Opacity" Value="1"/>
        </Trigger>
        <Trigger Property="IsEnabled" Value="False"><Setter Property="Opacity" Value="0.5"/></Trigger>
      </ControlTemplate.Triggers>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
  <Style x:Key="Input" TargetType="TextBox">
    <Setter Property="Foreground" Value="$($C.text)"/><Setter Property="CaretBrush" Value="$($C.text)"/><Setter Property="FontSize" Value="13"/>
    <Setter Property="SelectionBrush" Value="$($C.accent)"/><Setter Property="FocusVisualStyle" Value="{x:Null}"/>
    <Setter Property="Template"><Setter.Value><ControlTemplate TargetType="TextBox">
      <Border x:Name="box" CornerRadius="9" Background="$($C.field)" BorderBrush="$($C.line)" BorderThickness="1" Padding="7,5">
        <Grid><TextBlock x:Name="hint" Text="{TemplateBinding Tag}" Foreground="$($C.muted)" Margin="2,0,0,0" IsHitTestVisible="False" Visibility="Collapsed" TextTrimming="CharacterEllipsis"/><ScrollViewer x:Name="PART_ContentHost"/></Grid>
      </Border>
      <ControlTemplate.Triggers>
        <Trigger Property="Text" Value=""><Setter TargetName="hint" Property="Visibility" Value="Visible"/></Trigger>
        <Trigger Property="IsKeyboardFocused" Value="True"><Setter TargetName="box" Property="BorderBrush" Value="$($C.accent)"/></Trigger>
      </ControlTemplate.Triggers>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
  <Style TargetType="ScrollBar">
    <Setter Property="Width" Value="6"/><Setter Property="MinWidth" Value="6"/><Setter Property="Background" Value="Transparent"/>
    <Setter Property="Template"><Setter.Value><ControlTemplate TargetType="ScrollBar">
      <Track x:Name="PART_Track" IsDirectionReversed="True"><Track.Thumb><Thumb><Thumb.Template><ControlTemplate TargetType="Thumb"><Border CornerRadius="3" Background="$($C.line)"/></ControlTemplate></Thumb.Template></Thumb></Track.Thumb></Track>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
</ResourceDictionary>
"@)

function Text([string]$value, [double]$size = 13, [string]$color = 'text', [string]$weight = 'Normal') {
  $t = New-Object System.Windows.Controls.TextBlock
  $t.Text = $value; $t.FontSize = $size; $t.Foreground = Brush $color; $t.FontWeight = $weight; $t.TextWrapping = 'Wrap'
  $t
}
function Gap($element, [double]$top) { $element.Margin = New-Object System.Windows.Thickness 0, $top, 0, 0; $element }
function Columns($grid, [string[]]$widths) {
  foreach ($w in $widths) {
    $c = New-Object System.Windows.Controls.ColumnDefinition
    if ($w -eq 'auto') { $c.Width = [System.Windows.GridLength]::Auto } else { $c.Width = New-Object System.Windows.GridLength ([double]$w), 'Star' }
    $grid.ColumnDefinitions.Add($c)
  }
}
function Place($grid, $element, [int]$row, [int]$column) {
  [System.Windows.Controls.Grid]::SetRow($element, $row); [System.Windows.Controls.Grid]::SetColumn($element, $column); [void]$grid.Children.Add($element)
}

# ---- Card blocks -----------------------------------------------------------------------------
function Meter([string]$label, [string]$value, [double]$share, $brush) {
  $stack = New-Object System.Windows.Controls.StackPanel
  $head = New-Object System.Windows.Controls.Grid; Columns $head @('1', 'auto')
  Place $head (Text $label 12 'muted') 0 0; Place $head (Text $value 12 'text' 'SemiBold') 0 1
  [void]$stack.Children.Add($head)
  $bar = New-Object System.Windows.Controls.Grid; $bar.Height = 5
  $share = [Math]::Max(0.0, [Math]::Min(1.0, $share))
  Columns $bar @([string]([Math]::Max($share, 0.0001)).ToString([Globalization.CultureInfo]::InvariantCulture), [string]([Math]::Max(1 - $share, 0.0001)).ToString([Globalization.CultureInfo]::InvariantCulture))
  $track = New-Object System.Windows.Controls.Border; $track.CornerRadius = 2.5; $track.Background = Brush 'soft'; [System.Windows.Controls.Grid]::SetColumnSpan($track, 2)
  Place $bar $track 0 0
  $fill = New-Object System.Windows.Controls.Border; $fill.CornerRadius = 2.5; $fill.Background = $brush
  Place $bar $fill 0 0
  [void]$stack.Children.Add((Gap $bar 4))
  $stack
}
function Block($block) {
  $stack = New-Object System.Windows.Controls.StackPanel
  if ($block.title) { [void]$stack.Children.Add((Text $block.title 12 'muted' 'SemiBold')) }
  switch ($block.type) {
    'stats' {
      $grid = New-Object System.Windows.Controls.Primitives.UniformGrid; $grid.Rows = 1
      foreach ($item in @($block.items)) {
        $cell = New-Object System.Windows.Controls.StackPanel
        [void]$cell.Children.Add((Text $item.label 12 'muted'))
        $value = Text $item.value 15 'text' 'SemiBold'; if ($item.tone -and $item.tone -ne 'neutral') { $value.Foreground = ToneBrush $item.tone }
        [void]$cell.Children.Add($value)
        if ($item.delta -or $item.hint) { [void]$cell.Children.Add((Text ((@($item.delta, $item.hint) | Where-Object { $_ }) -join '  ') 11 'muted')) }
        [void]$grid.Children.Add($cell)
      }
      [void]$stack.Children.Add($grid)
    }
    'rows' {
      foreach ($item in @($block.items)) {
        $grid = New-Object System.Windows.Controls.Grid; Columns $grid @('1', '1.6')
        Place $grid (Text $item.label 12.5 'muted') 0 0; Place $grid (Text ([string]$item.value) 12.5) 0 1
        [void]$stack.Children.Add((Gap $grid 3))
      }
    }
    'meters' { foreach ($item in @($block.items)) { [void]$stack.Children.Add((Gap (Meter $item.label $item.value ([double]$item.share) (ToneBrush $item.tone)) 5)) } }
    'steps' {
      foreach ($item in @($block.items)) {
        $grid = New-Object System.Windows.Controls.Grid; Columns $grid @('auto', '1')
        $mark = switch ($item.state) { 'done' { [char]0x2713 } 'active' { [char]0x25B8 } 'failed' { [char]0x2715 } default { [char]0x25CB } }
        $sign = Text ([string]$mark) 12.5 'muted'; $sign.Width = 20
        if ($item.state -eq 'done') { $sign.Foreground = Brush 'good' } elseif ($item.state -eq 'failed') { $sign.Foreground = Brush 'danger' } elseif ($item.state -eq 'active') { $sign.Foreground = Brush 'accent' }
        $label = $item.label; if ($item.value) { $label = $label + '  ' + $item.value }
        Place $grid $sign 0 0; Place $grid (Text $label 12.5) 0 1
        [void]$stack.Children.Add((Gap $grid 3))
      }
    }
    'table' {
      $grid = New-Object System.Windows.Controls.Grid
      Columns $grid @($block.columns | ForEach-Object { '1' })
      $r = 0
      foreach ($row in (@(, @($block.columns)) + @($block.rows | ForEach-Object { , @($_) }))) {
        $grid.RowDefinitions.Add((New-Object System.Windows.Controls.RowDefinition))
        for ($i = 0; $i -lt @($row).Count; $i++) {
          $cell = if ($r -eq 0) { Text ([string]@($row)[$i]) 11.5 'muted' 'SemiBold' } else { Text ([string]@($row)[$i]) 12.5 }
          $cell.Margin = New-Object System.Windows.Thickness 0, 3, 8, 0
          Place $grid $cell $r $i
        }
        $r++
      }
      [void]$stack.Children.Add($grid)
    }
    'tags' {
      $wrap = New-Object System.Windows.Controls.WrapPanel
      foreach ($item in @($block.items)) {
        $chip = New-Object System.Windows.Controls.Border; $chip.CornerRadius = 8; $chip.Background = Brush 'soft'; $chip.Padding = '8,2'; $chip.Margin = '0,3,6,0'; $chip.Child = Text $item.label 12
        [void]$wrap.Children.Add($chip)
      }
      [void]$stack.Children.Add($wrap)
    }
    'callout' {
      $box = New-Object System.Windows.Controls.Border; $box.CornerRadius = 8; $box.Background = Brush 'soft'; $box.Padding = '10,7'
      $box.BorderThickness = '3,0,0,0'; $box.BorderBrush = ToneBrush $block.tone; $box.Child = Text $block.text 12.5
      [void]$stack.Children.Add($box)
    }
    default { if ($block.text) { [void]$stack.Children.Add((Text $block.text 12.5)) } }
  }
  $stack
}

# ---- Fields ----------------------------------------------------------------------------------
# Each field keeps its controls in a hashtable; ReadField turns them into a value.
# One choice of a single-choice field is always on; Checked and Unchecked cover mouse, keyboard and
# assistive tools alike.
function OnChecked($button) {
  $state = $button.DataContext
  if ($state.type -ne 'multi') {
    $state.last = $button
    foreach ($other in $state.options) { if ($other -ne $button) { $other.IsChecked = $false } }
  }
  if ($state.own -and $button -eq $state.ownButton) { $state.own.Visibility = 'Visible'; if ($state.own.IsLoaded) { [void]$state.own.Focus() } }
}
function OnUnchecked($button) {
  $state = $button.DataContext
  if ($state.type -ne 'multi' -and $state.last -eq $button) { $button.IsChecked = $true; return }
  if ($state.own -and $button -eq $state.ownButton) { $state.own.Visibility = 'Collapsed' }
}
function NewOption($state, [string]$label, [string]$hint, $value, [bool]$on) {
  $button = New-Object System.Windows.Controls.Primitives.ToggleButton
  $button.Style = $styles['Option']
  $button.Tag = New-Object System.Windows.CornerRadius $(if ($state.type -eq 'multi') { 4 } else { 8 })
  $content = New-Object System.Windows.Controls.StackPanel
  [void]$content.Children.Add((Text $label 12.5))
  if ($hint) {
    # One line; the whole hint is in the tooltip.
    $small = Text $hint 11 'muted'; $small.TextWrapping = 'NoWrap'; $small.TextTrimming = 'CharacterEllipsis'; $small.ToolTip = $hint
    [void]$content.Children.Add($small)
  }
  $button.Content = $content; $button.Margin = '0,4,0,0'; $button.DataContext = $state
  [System.Windows.Automation.AutomationProperties]::SetName($button, $label)
  $button.Resources['value'] = $value
  [void]$state.options.Add($button)
  if ($on) { $button.IsChecked = $true; $state.last = $button }
  $button.Add_Checked({ OnChecked $this }); $button.Add_Unchecked({ OnUnchecked $this })
  $button
}
function NewInput([string]$value, [string]$hint, [bool]$lines) {
  $box = New-Object System.Windows.Controls.TextBox
  $box.Style = $styles['Input']; $box.Text = $value; $box.Tag = $hint; $box.Margin = '0,4,0,0'; $box.FontSize = 12.5; $box.MaxLength = 1000
  if ($lines) { $box.AcceptsReturn = $true; $box.TextWrapping = 'Wrap'; $box.MinLines = 1; $box.MaxLines = 4; $box.VerticalScrollBarVisibility = 'Auto' }
  $box
}
function Field($field, $labels, $panel) {
  $state = @{ id = $field.id; type = $field.type; options = New-Object System.Collections.ArrayList; own = $null; ownButton = $null; box = $null; last = $null }
  if ($field.prompt) {
    $prompt = $field.prompt; if ($field.optional) { $prompt = $prompt + '  (' + $labels.optional + ')' }
    [void]$panel.Children.Add((Gap (Text $prompt 12.5 'text' 'SemiBold') 6))
  }
  if ($field.type -eq 'single' -or $field.type -eq 'multi') {
    $chosen = @($field.value)
    foreach ($option in @($field.options)) { [void]$panel.Children.Add((NewOption $state $option.label ([string]$option.hint) $option.value ($chosen -ccontains $option.value))) }
    if ($field.custom) {
      $state.ownButton = NewOption $state $labels.other '' $null $false
      [void]$panel.Children.Add($state.ownButton)
      $state.own = NewInput '' $labels.otherHint $true
      $state.own.Visibility = 'Collapsed'
      [void]$panel.Children.Add($state.own)
    }
  } else {
    $hint = [string]$field.placeholder; if (-not $hint) { $hint = [string]$labels[[string]$field.type] }
    $state.box = NewInput ([string]$field.value) $hint ($field.type -eq 'text')
    [System.Windows.Automation.AutomationProperties]::SetName($state.box, [string]$field.prompt)
    [void]$panel.Children.Add($state.box)
  }
  $state
}
function ReadField($state) {
  if ($state.box) { return $state.box.Text.Trim() }
  $picked = @($state.options | Where-Object { $_.IsChecked -and $_ -ne $state.ownButton } | ForEach-Object { $_.Resources['value'] })
  if ($state.ownButton -and $state.ownButton.IsChecked -and $state.own.Text.Trim()) {
    $words = @($state.options | Where-Object { $_.IsChecked -and $_ -ne $state.ownButton } | ForEach-Object { $_.Content.Children[0].Text }) + @($state.own.Text.Trim())
    return @{ custom = ($words -join ', ') }
  }
  if ($state.type -eq 'multi') { return , $picked }
  if ($picked.Count -gt 0) { return $picked[0] }
  return ''
}

# ---- The window ------------------------------------------------------------------------------
# One window per waiting session (cards of that session are pages of it), one separate window for
# the latest finished turn, and one aggregate window once more than three sessions wait. New windows
# grow upward from the bottom-right corner: the first session at the bottom, later ones above it.
$script:cards = New-Object System.Collections.Specialized.OrderedDictionary
$script:states = New-Object System.Collections.Specialized.OrderedDictionary
$script:waitingOrder = New-Object System.Collections.ArrayList
$script:doneState = $null
$script:aggregateState = $null
$script:defaultLabels = $null
$script:serial = 0
$script:arranging = $false
$script:ending = $false
$WIDTH = 332
$GAP = 8
$LIMIT = 3

function CardOf([string]$id) {
  if ($script:cards.Contains($id)) { return $script:cards[$id] }
  return $null
}
function NewState([string]$key, [string]$kind, $labels) {
  @{ key = $key; kind = $kind; cards = New-Object System.Collections.ArrayList; page = 0; labels = $labels;
    data = $null; app = ''; ownerPid = 0; window = $null; ui = $null; visible = $false; dismissed = $false; sessionId = '' }
}
function ConvertLabels($data) {
  $labels = @{}
  if ($null -ne $data.labels) { foreach ($p in $data.labels.PSObject.Properties) { $labels[$p.Name] = $p.Value } }
  $labels
}
function Pages($state) {
  $list = New-Object System.Collections.ArrayList
  foreach ($id in @($state.cards)) {
    $entry = CardOf ([string]$id)
    if ($null -eq $entry) { continue }
    for ($i = 0; $i -lt $entry.pages.Count; $i++) { [void]$list.Add(@{ card = [string]$id; step = $i }) }
  }
  , $list
}
function LatestWaiting() {
  $last = ''
  foreach ($entry in @($script:cards.Values)) {
    if ($entry.group -eq 'waiting') { $last = [string]$entry.sessionId }
  }
  $last
}
function WaitingCount() {
  $count = 0
  foreach ($key in @($script:waitingOrder)) {
    $state = $script:states[$key]
    if ($null -ne $state -and $state.cards.Count -gt 0) { $count++ }
  }
  $count
}
function ShowWindow($state) {
  if ($null -eq $state.ui) { BuildWindow $state }
  if (-not $state.visible) {
    $state.window.Show()
    $state.visible = $true
  }
}
function HideWindow($state) {
  if ($null -ne $state -and $null -ne $state.window -and $state.visible) {
    $state.window.Hide()
    $state.visible = $false
  }
}
function EnsureAggregate() {
  if ($null -ne $script:aggregateState) { return $script:aggregateState }
  $labels = $script:defaultLabels
  if ($null -eq $labels) { $labels = @{} }
  $state = NewState 'aggregate' 'aggregate' $labels
  foreach ($key in @($script:waitingOrder)) {
    $waiting = $script:states[$key]
    if ($null -ne $waiting -and $waiting.app) { $state.app = $waiting.app; $state.ownerPid = [int]$waiting.ownerPid; break }
  }
  $script:aggregateState = $state
  $state
}
function Arrange() {
  if ($script:arranging) { return }
  $script:arranging = $true
  try {
    $area = [System.Windows.SystemParameters]::WorkArea
    $rows = New-Object System.Collections.ArrayList
    $rank = 0
    foreach ($key in @($script:waitingOrder)) {
      $state = $script:states[$key]
      if ($null -eq $state -or $state.cards.Count -eq 0) { continue }
      if ($rank -lt $LIMIT) { [void]$rows.Add($state); $rank++ } else { HideWindow $state }
    }
    if ((WaitingCount) -gt $LIMIT) {
      $agg = EnsureAggregate
      $agg.sessionId = LatestWaiting
      if (-not $agg.dismissed) {
        Render $agg
        [void]$rows.Add($agg)
      } else { HideWindow $agg }
    } elseif ($null -ne $script:aggregateState) {
      HideWindow $script:aggregateState
    }
    if ($null -ne $script:doneState -and $script:doneState.cards.Count -gt 0) {
      [void]$rows.Add($script:doneState)
    } elseif ($null -ne $script:doneState) {
      HideWindow $script:doneState
    }
    $bottom = $area.Bottom - 2
    foreach ($state in $rows) {
      ShowWindow $state
      if ($state.kind -eq 'aggregate') { Render $state }
      $state.window.UpdateLayout()
      $width = $state.window.ActualWidth
      $height = $state.window.ActualHeight
      if ($width -le 0) { $width = $WIDTH }
      if ($height -le 0) { $height = 140 }
      $state.window.Left = $area.Right - $width - 2
      $state.window.Top = [Math]::Max($area.Top, $bottom - $height)
      $bottom = $state.window.Top - $GAP
    }
  } finally {
    $script:arranging = $false
  }
}

# ---- Focus -----------------------------------------------------------------------------------
$script:focusNative = $null
function FocusApp([string]$name, [int]$owner = 0) {
  if (-not $name) { return }
  try {
    if ($null -eq $script:focusNative) {
      $script:focusNative = Add-Type -PassThru -Namespace DeepPtc -Name FocusWindow -MemberDefinition '[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr window, int command); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr window); [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr window); [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr window);'
    }
    $handle = [IntPtr]::Zero
    if ($owner -gt 0) {
      foreach ($process in @(Get-Process -Id $owner -ErrorAction SilentlyContinue)) {
        if ($process.MainWindowHandle -ne [IntPtr]::Zero) { $handle = [IntPtr]$process.MainWindowHandle; break }
      }
    }
    if ($handle -eq [IntPtr]::Zero) {
      foreach ($process in @(Get-Process -Name $name -ErrorAction SilentlyContinue)) {
        if ($process.MainWindowHandle -eq [IntPtr]::Zero) { continue }
        $handle = [IntPtr]$process.MainWindowHandle
        break
      }
    }
    if ($handle -eq [IntPtr]::Zero) { return }
    if ($script:focusNative::IsIconic($handle)) { [void]$script:focusNative::ShowWindow($handle, 9) }
    elseif (-not $script:focusNative::IsWindowVisible($handle)) { [void]$script:focusNative::ShowWindow($handle, 5) }
    [void]$script:focusNative::SetForegroundWindow($handle)
  } catch { }
}
function ForegroundIs([string]$name) {
  try {
    if ($null -eq $script:native) {
      $script:native = Add-Type -PassThru -Namespace DeepPtc -Name Foreground -MemberDefinition '[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr window, out uint id);'
    }
    $processId = 0
    [void]$script:native::GetWindowThreadProcessId($script:native::GetForegroundWindow(), [ref]$processId)
    return (Get-Process -Id $processId).ProcessName -eq $name
  } catch { return $false }
}

# ---- Card rendering --------------------------------------------------------------------------
function QuietButton($content, [string]$name, $click) {
  $b = New-Object System.Windows.Controls.Button; $b.Style = $styles['Quiet']; $b.Content = $content; $b.VerticalAlignment = 'Center'
  if ($name) { $b.ToolTip = $name; [System.Windows.Automation.AutomationProperties]::SetName($b, $name) }
  $b.Add_Click($click); $b
}
function BuildWindow($state) {
  $labels = $state.labels
  $window = New-Object System.Windows.Window
  $window.WindowStyle = 'None'; $window.AllowsTransparency = $true; $window.Background = [System.Windows.Media.Brushes]::Transparent
  $window.ResizeMode = 'NoResize'; $window.ShowInTaskbar = $false; $window.Topmost = $true; $window.ShowActivated = $false
  $window.SizeToContent = 'Height'; $window.Width = $WIDTH; $window.FontFamily = New-Object System.Windows.Media.FontFamily $fontName
  $window.UseLayoutRounding = $true; $window.SnapsToDevicePixels = $true; $window.Title = 'Deep PTC ' + [string]$state.key
  $window.Tag = $state
  foreach ($key in @($styles.Keys)) { $window.Resources[$key] = $styles[$key] }
  $area = [System.Windows.SystemParameters]::WorkArea
  $window.Left = $area.Right - $WIDTH - 2; $window.Top = $area.Bottom
  $layers = New-Object System.Windows.Controls.Grid; $window.Content = $layers
  $back = New-Object System.Windows.Controls.Border; $back.CornerRadius = 14; $back.Background = Brush 'card'; $back.Margin = 12
  $shadow = New-Object System.Windows.Media.Effects.DropShadowEffect; $shadow.BlurRadius = 18; $shadow.ShadowDepth = 3; $shadow.Direction = 270; $shadow.Opacity = 0.26
  $back.Effect = $shadow; [void]$layers.Children.Add($back)
  $shell = New-Object System.Windows.Controls.Border; $shell.CornerRadius = 14; $shell.Background = Brush 'card'; $shell.BorderBrush = Brush 'line'; $shell.BorderThickness = 1; $shell.Margin = 12
  [void]$layers.Children.Add($shell)
  $page = New-Object System.Windows.Controls.StackPanel; $page.Margin = '14,9,14,11'; $shell.Child = $page
  $head = New-Object System.Windows.Controls.Grid; Columns $head @('auto', '1', 'auto', 'auto', 'auto', 'auto')
  $dot = New-Object System.Windows.Shapes.Ellipse; $dot.Width = 7; $dot.Height = 7; $dot.VerticalAlignment = 'Center'; $dot.Margin = '0,0,7,0'
  $kicker = Text '' 11.5 'muted'; $kicker.VerticalAlignment = 'Center'; $kicker.TextWrapping = 'NoWrap'; $kicker.TextTrimming = 'CharacterEllipsis'
  $prev = QuietButton ([string][char]0x2039) ([string]$labels.previous) { param($sender, $e) Turn $sender.Tag -1 }
  $prev.Tag = $state
  $count = Text '' 11.5 'muted'; $count.VerticalAlignment = 'Center'; $count.Margin = '1,0,1,0'
  $next = QuietButton ([string][char]0x203A) ([string]$labels.next) { param($sender, $e) Turn $sender.Tag 1 }
  $next.Tag = $state
  $close = QuietButton ([string][char]0x2715) ([string]$labels.hide) { param($sender, $e) CloseState $sender.Tag }
  $close.Tag = $state
  $close.FontSize = 10; $close.Margin = '2,0,-6,0'
  Place $head $dot 0 0; Place $head $kicker 0 1; Place $head $prev 0 2; Place $head $count 0 3; Place $head $next 0 4; Place $head $close 0 5
  [void]$page.Children.Add($head)
  $title = Text '' 13.5 'text' 'SemiBold'; [void]$page.Children.Add((Gap $title 1))
  $title.MaxHeight = 56; $title.TextTrimming = 'CharacterEllipsis'
  $subtitle = Text '' 11.5 'muted'; $subtitle.MaxHeight = 32; $subtitle.TextTrimming = 'CharacterEllipsis'; [void]$page.Children.Add((Gap $subtitle 2))
  $scroll = New-Object System.Windows.Controls.ScrollViewer
  $scroll.VerticalScrollBarVisibility = 'Auto'; $scroll.MaxHeight = [Math]::Max(120, [Math]::Min(232, $area.Height - 220)); $scroll.Margin = '0,2,-6,0'
  [void]$page.Children.Add($scroll)
  $note = Text '' 11 'muted'; $note.MaxHeight = 30; $note.TextTrimming = 'CharacterEllipsis'; [void]$page.Children.Add((Gap $note 6))
  $errorText = Text '' 11.5 'danger'; [void]$page.Children.Add((Gap $errorText 5))
  $foot = New-Object System.Windows.Controls.Grid; Columns $foot @('auto', '1')
  $go = QuietButton $labels.open '' { param($sender, $e) OpenState $sender.Tag }; $go.Margin = '-6,0,0,0'
  $go.Tag = $state
  Place $foot $go 0 0
  $actions = New-Object System.Windows.Controls.WrapPanel; $actions.HorizontalAlignment = 'Right'; Place $foot $actions 0 1
  [void]$page.Children.Add((Gap $foot 8))
  $window.Add_SizeChanged({ param($sender, $e) Arrange })
  $window.Add_PreviewKeyDown({
    param($sender, $e)
    if ($e.Key -eq 'Escape') { CloseState $sender.Tag; $e.Handled = $true }
    elseif ($e.OriginalSource -isnot [System.Windows.Controls.TextBox]) {
      if ($e.Key -eq 'Left') { Turn $sender.Tag -1; $e.Handled = $true } elseif ($e.Key -eq 'Right') { Turn $sender.Tag 1; $e.Handled = $true }
    }
  })
  $window.Add_Closing({
    param($sender, $e)
    if (-not $script:ending) { $e.Cancel = $true; HideAllNotices }
  })
  $state.ui = @{ window = $window; layers = $layers; dot = $dot; kicker = $kicker; prev = $prev; count = $count; next = $next; title = $title
    subtitle = $subtitle; scroll = $scroll; note = $note; error = $errorText; actions = $actions; go = $go; foot = $foot; labels = $labels }
  $state.window = $window
}
function ShowText($element, [string]$value) { $element.Text = $value; $element.ToolTip = $(if ($value.Length -gt 60) { $value } else { $null }); $element.Visibility = $(if ($value) { 'Visible' } else { 'Collapsed' }) }
function ActionButton([string]$label, [string]$style, $state, [string]$button) {
  $b = New-Object System.Windows.Controls.Button
  $b.Style = switch ($style) { 'primary' { $styles['Primary'] } 'danger' { $styles['Danger'] } default { $styles['Button'] } }
  $b.Content = $label; $b.Margin = '6,0,0,4'
  if ($button) {
    $b.Tag = @{ state = $state; id = $button }
    $b.Add_Click({ param($sender, $e) SubmitCard $sender.Tag.state $sender.Tag.id })
  } else {
    $b.Tag = $state
    $b.Add_Click({ param($sender, $e) Turn $sender.Tag 1 })
  }
  [void]$state.ui.actions.Children.Add($b)
}
function Animate($element, $property, [double]$from, [double]$to, [int]$milliseconds) {
  try {
    $animation = New-Object System.Windows.Media.Animation.DoubleAnimation
    $animation.From = $from
    $animation.To = $to
    $animation.Duration = [System.Windows.Duration]::new([TimeSpan]::FromMilliseconds($milliseconds))
    $element.BeginAnimation($property, $animation)
  } catch {
    # Animation is decoration. A rendering limitation must never stop a page turn or the notice process.
    [Console]::Error.WriteLine('notice animation skipped: ' + $_.Exception.Message)
  }
}
function Render($state, [int]$direction = 0) {
  if ($null -eq $state -or $null -eq $state.ui) { return }
  $ui = $state.ui
  if ($state.kind -eq 'aggregate') {
    $ui.dot.Fill = ToneBrush 'accent'
    $ui.kicker.Text = [string]$state.labels.app
    ShowText $ui.title ([string]$state.labels.aggregateTitle)
    ShowText $ui.subtitle ([string]$state.labels.aggregateNote)
    $ui.scroll.Visibility = 'Collapsed'; $ui.scroll.Content = $null
    ShowText $ui.note ''
    ShowText $ui.error ''
    $ui.actions.Children.Clear()
    foreach ($part in @($ui.prev, $ui.count, $ui.next)) { $part.Visibility = 'Collapsed' }
    $ui.go.IsEnabled = $true
    return
  }
  if ($state.kind -eq 'done') {
    if ($state.cards.Count -eq 0) { return }
    $entry = CardOf ([string]$state.cards[0])
    if ($null -eq $entry) { return }
    $data = $entry.data
    $ui.dot.Fill = ToneBrush ([string]$data.tone)
    $ui.kicker.Text = [string]$data.kicker
    ShowText $ui.title ([string]$data.title)
    ShowText $ui.subtitle ([string]$data.subtitle)
    $ui.scroll.Visibility = 'Collapsed'; $ui.scroll.Content = $null
    ShowText $ui.note ([string]$data.note)
    ShowText $ui.error ([string]$entry.error)
    $ui.actions.Children.Clear()
    foreach ($part in @($ui.prev, $ui.count, $ui.next)) { $part.Visibility = 'Collapsed' }
    $ui.go.IsEnabled = $true
    return
  }
  $pages = Pages $state
  if ($pages.Count -eq 0) { HideWindow $state; return }
  if ($state.page -lt 0) { $state.page = 0 }
  if ($state.page -ge $pages.Count) { $state.page = $pages.Count - 1 }
  $at = $pages[$state.page]
  $entry = CardOf ([string]$at.card)
  if ($null -eq $entry) { return }
  $index = [int]$state.page
  $many = $pages.Count -gt 1
  $ui.dot.Fill = ToneBrush ([string]$entry.data.tone)
  $ui.kicker.Text = [string]$entry.data.kicker
  foreach ($part in @($ui.prev, $ui.count, $ui.next)) { $part.Visibility = $(if ($many) { 'Visible' } else { 'Collapsed' }) }
  $ui.count.Text = [string]($index + 1) + '/' + $pages.Count
  $ui.prev.IsEnabled = $index -gt 0; $ui.next.IsEnabled = $index -lt $pages.Count - 1
  ShowText $ui.title ([string]$entry.data.title)
  ShowText $ui.subtitle ([string]$entry.data.subtitle)
  $ui.scroll.Content = $entry.pages[[int]$at.step]; $ui.scroll.ScrollToTop()
  $ui.scroll.Visibility = $(if ($entry.pages[[int]$at.step].Children.Count -gt 0) { 'Visible' } else { 'Collapsed' })
  ShowText $ui.note ([string]$entry.data.note)
  ShowText $ui.error ([string]$entry.error)
  $ui.actions.Children.Clear()
  if ([int]$at.step -lt $entry.pages.Count - 1) { ActionButton $ui.labels.nextQuestion 'primary' $state $null }
  else { foreach ($button in @($entry.data.buttons)) { if ($button) { ActionButton ([string]$button.label) ([string]$button.style) $state ([string]$button.id) } } }
  $ui.scroll.IsEnabled = -not $entry.busy; $ui.actions.IsEnabled = -not $entry.busy; $ui.go.IsEnabled = -not $entry.busy
  if ($direction -ne 0) {
    $move = New-Object System.Windows.Media.TranslateTransform; $ui.scroll.RenderTransform = $move
    Animate $move ([System.Windows.Media.TranslateTransform]::XProperty) (14 * $direction) 0 160
    Animate $ui.scroll ([System.Windows.UIElement]::OpacityProperty) 0.2 1 160
  }
}
function Turn($state, [int]$by) {
  if ($null -eq $state -or $state.kind -ne 'waiting') { return }
  $pages = Pages $state
  if ($pages.Count -eq 0) { return }
  $next = [int]$state.page + $by
  if ($next -ge 0 -and $next -lt $pages.Count) {
    $state.page = $next
    try { Render $state $by } catch { [Console]::Error.WriteLine('notice page render failed: ' + $_.Exception.Message) }
  }
}
function SubmitCard($state, [string]$button) {
  if ($null -eq $state -or $state.kind -ne 'waiting') { return }
  $pages = Pages $state
  if ($pages.Count -eq 0) { return }
  $entry = CardOf ([string]$pages[$state.page].card)
  if ($null -eq $entry) { return }
  $values = @{}
  foreach ($field in $entry.fields) { $values[$field.id] = ReadField $field }
  $entry.error = ''; $entry.busy = $true
  Render $state
  Send @{ event = 'submit'; id = $entry.id; button = $button; values = $values }
}
function OpenState($state) {
  if ($null -eq $state) { return }
  $id = 'aggregate'; $sessionId = [string]$state.sessionId
  if ($state.kind -eq 'waiting') {
    $pages = Pages $state
    if ($pages.Count -gt 0) { $entry = CardOf ([string]$pages[$state.page].card); if ($null -ne $entry) { $id = $entry.id; $sessionId = [string]$entry.sessionId } }
  } elseif ($state.kind -eq 'done') {
    if ($state.cards.Count -gt 0) { $entry = CardOf ([string]$state.cards[0]); if ($null -ne $entry) { $id = $entry.id; $sessionId = [string]$entry.sessionId } }
  }
  FocusApp ([string]$state.app) ([int]$state.ownerPid)
  Send @{ event = 'open'; id = $id; sessionId = $sessionId }
  if ($state.kind -eq 'aggregate') { $state.dismissed = $true; HideWindow $state; Arrange }
  elseif ($id -ne 'aggregate') { DropCard $id }
}
function CloseState($state) {
  if ($null -eq $state) { return }
  if ($state.kind -eq 'aggregate') { $state.dismissed = $true; HideWindow $state; return }
  $ids = @($state.cards)
  foreach ($id in $ids) { Send @{ event = 'hide'; id = [string]$id } }
  foreach ($id in $ids) { DropCard ([string]$id) }
}
function DropCard([string]$id) {
  $entry = CardOf $id
  if ($null -eq $entry) { return }
  [void]$script:cards.Remove($id)
  if ($entry.group -eq 'done') {
    if ($null -ne $script:doneState) {
      [void]$script:doneState.cards.Remove($id)
      if ($script:doneState.cards.Count -eq 0) { HideWindow $script:doneState; $script:doneState = $null } else { Render $script:doneState }
    }
    Arrange
    return
  }
  $key = 'waiting|' + [string]$entry.sessionId
  $state = $script:states[$key]
  if ($null -ne $state) {
    [void]$state.cards.Remove($id)
    if ($state.cards.Count -eq 0) {
      HideWindow $state
      $script:states.Remove($key)
      [void]$script:waitingOrder.Remove($key)
    } else {
      $pages = Pages $state
      if ($state.page -ge $pages.Count) { $state.page = $pages.Count - 1 }
      Render $state
    }
  }
  Arrange
}
function HideAllNotices() {
  $ids = @()
  foreach ($entry in @($script:cards.Values)) { $ids += [string]$entry.id }
  foreach ($id in $ids) { Send @{ event = 'hide'; id = $id } }
  foreach ($state in @($script:states.Values)) { HideWindow $state }
  if ($null -ne $script:aggregateState) { HideWindow $script:aggregateState }
  if ($null -ne $script:doneState) { HideWindow $script:doneState }
  $script:cards.Clear(); $script:states.Clear(); $script:waitingOrder.Clear()
  $script:doneState = $null; $script:aggregateState = $null
}
function ShowNotice($data) {
  $id = [string]$data.id
  if ($script:cards.Contains($id)) { return }
  $labels = ConvertLabels $data
  if ($null -eq $script:defaultLabels) { $script:defaultLabels = $labels }
  $group = [string]$data.group
  if (-not $group) { $group = 'waiting' }
  $sessionId = [string]$data.sessionId
  if (-not $sessionId) { $sessionId = $id }
  $ownerPid = 0
  try { if ($null -ne $data.hostPid) { $ownerPid = [int]$data.hostPid } } catch { }
  $entry = @{ id = $id; data = $data; pages = New-Object System.Collections.ArrayList; fields = New-Object System.Collections.ArrayList
    error = ''; busy = $false; sessionId = $sessionId; group = $group; ownerPid = $ownerPid; arrival = ($script:serial + 1) }
  $script:serial++
  $page = New-Object System.Windows.Controls.StackPanel; $page.Margin = '0,0,8,0'
  foreach ($block in @($data.blocks)) { if ($block) { [void]$page.Children.Add((Gap (Block $block) 6)) } }
  $first = $true
  foreach ($field in @($data.fields)) {
    if (-not $field) { continue }
    if (-not $first) { [void]$entry.pages.Add($page); $page = New-Object System.Windows.Controls.StackPanel; $page.Margin = '0,0,8,0' }
    $first = $false
    [void]$entry.fields.Add((Field $field $labels $page))
  }
  [void]$entry.pages.Add($page)
  $script:cards[$id] = $entry
  if ($group -eq 'done') {
    if ($null -ne $script:doneState) {
      foreach ($old in @($script:doneState.cards)) { [void]$script:cards.Remove([string]$old) }
      $script:doneState.cards.Clear()
    } else {
      $script:doneState = NewState 'done' 'done' $labels
    }
    $state = $script:doneState
    $state.labels = $labels; $state.app = [string]$data.app; $state.ownerPid = $ownerPid; $state.data = $data
    [void]$state.cards.Add($id)
    ShowWindow $state
    Render $state
  } else {
    $key = 'waiting|' + $sessionId
    $state = $script:states[$key]
    if ($null -eq $state) {
      $state = NewState $key 'waiting' $labels
      $state.sessionId = $sessionId
      $script:states[$key] = $state
      [void]$script:waitingOrder.Add($key)
    }
    $state.labels = $labels; $state.app = [string]$data.app; $state.ownerPid = $ownerPid
    [void]$state.cards.Add($id)
    if ($state.page -ge (Pages $state).Count) { $state.page = (Pages $state).Count - 1 }
    if ($null -ne $script:aggregateState) { $script:aggregateState.dismissed = $false }
    ShowWindow $state
    Render $state
  }
  Arrange
}
function ShowSafely($data) {
  $id = [string]$data.id
  try { ShowNotice $data; return } catch { [Console]::Error.WriteLine('notice fallback: ' + $_.Exception.Message + ' @ ' + $_.InvocationInfo.ScriptLineNumber) }
  try {
    if ($script:cards.Contains($id)) { DropCard $id }
    ShowNotice ([pscustomobject]@{ op = 'show'; id = $id; sessionId = [string]$data.sessionId; group = [string]$data.group; kicker = [string]$data.kicker; title = [string]$data.title; subtitle = ''; tone = [string]$data.tone
      blocks = @(); note = ''; fields = @(); buttons = @(); labels = $data.labels; app = [string]$data.app })
  } catch {
    [Console]::Error.WriteLine('notice failed: ' + $_.Exception.Message)
    DropCard $id
    Send @{ event = 'hide'; id = $id }
  }
}

# ---- Sound -----------------------------------------------------------------------------------
$script:sounds = New-Object System.Collections.ArrayList
function PlayAlert($message) {
  try {
    $volume = 0.7
    if ($null -ne $message.volume) { $volume = [double]$message.volume / 100.0 }
    $volume = [Math]::Max(0.0, [Math]::Min(1.0, $volume))
    $start = $null
    if ($null -ne $message.start) { $start = [double]$message.start }
    $end = $null
    if ($null -ne $message.end) { $end = [double]$message.end }
    $seconds = 1.2
    if ($null -ne $start -and $null -ne $end) { $seconds = $end - $start } elseif ($null -ne $end) { $seconds = $end }
    $alert = New-Object System.Windows.Media.MediaPlayer
    $alert.Volume = $volume
    $alert.add_MediaFailed({ param($sender, $args) [Console]::Error.WriteLine('sound failed: ' + $args.ErrorException.Message) })
    $alert.Open([Uri]([string]$message.path))
    [void]$script:sounds.Add([pscustomobject]@{ Player = $alert; Start = $start; Started = $false; Born = (Get-Date); StopAt = (Get-Date); Seconds = $seconds })
  } catch { [Console]::Error.WriteLine($_.Exception.Message) }
}
function TickSounds {
  $now = Get-Date
  for ($i = $script:sounds.Count - 1; $i -ge 0; $i--) {
    $entry = $script:sounds[$i]
    try {
      if (-not $entry.Started) {
        if ($entry.Player.NaturalDuration.HasTimeSpan) {
          if ($null -ne $entry.Start) { $entry.Player.Position = [TimeSpan]::FromSeconds([double]$entry.Start) }
          $entry.Player.Play()
          $entry.Started = $true
          $entry.StopAt = $now.AddSeconds([Math]::Max(0.3, [double]$entry.Seconds))
        } elseif (($now - $entry.Born).TotalSeconds -gt 3) {
          try { $entry.Player.Close() } catch { }
          $script:sounds.RemoveAt($i)
        }
        continue
      }
      if ($now -ge $entry.StopAt) {
        try { $entry.Player.Close() } catch { }
        $script:sounds.RemoveAt($i)
      }
    } catch {
      try { $entry.Player.Close() } catch { }
      $script:sounds.RemoveAt($i)
    }
  }
}
$script:soundTimer = New-Object System.Windows.Threading.DispatcherTimer
$script:soundTimer.Interval = [TimeSpan]::FromMilliseconds(60)
$script:soundTimer.Add_Tick({ TickSounds })
$script:soundTimer.Start()

# ---- Messages --------------------------------------------------------------------------------
function Handle($message) {
  switch ($message.op) {
    'show' { if (-not ($message.unless -and (ForegroundIs ([string]$message.unless)))) { ShowSafely $message } else { Send @{ event = 'hide'; id = [string]$message.id } } }
    'close' { DropCard ([string]$message.id) }
    'error' {
      $id = [string]$message.id
      $entry = CardOf $id
      if ($null -ne $entry) {
        $entry.error = [string]$message.text; $entry.busy = $false
        if ($entry.group -eq 'done') { if ($null -ne $script:doneState) { Render $script:doneState } }
        else { $state = $script:states['waiting|' + [string]$entry.sessionId]; if ($null -ne $state) { Render $state } }
      }
    }
    'sound' { PlayAlert $message }
    'exit' {
      $script:ending = $true
      foreach ($state in @($script:states.Values)) { if ($null -ne $state.window) { $state.window.Close() } }
      if ($null -ne $script:doneState -and $null -ne $script:doneState.window) { $script:doneState.window.Close() }
      if ($null -ne $script:aggregateState -and $null -ne $script:aggregateState.window) { $script:aggregateState.window.Close() }
      [System.Windows.Threading.Dispatcher]::CurrentDispatcher.InvokeShutdown()
    }
  }
}
$script:pending = $reader.ReadLineAsync()
$timer = New-Object System.Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromMilliseconds(40)
$timer.Add_Tick({
  while ($script:pending.IsCompleted) {
    $line = $script:pending.Result
    if ($null -eq $line) {
      $timer.Stop(); $script:ending = $true
      foreach ($state in @($script:states.Values)) { if ($null -ne $state.window) { $state.window.Close() } }
      if ($null -ne $script:doneState -and $null -ne $script:doneState.window) { $script:doneState.window.Close() }
      if ($null -ne $script:aggregateState -and $null -ne $script:aggregateState.window) { $script:aggregateState.window.Close() }
      [System.Windows.Threading.Dispatcher]::CurrentDispatcher.InvokeShutdown()
      return
    }
    $script:pending = $reader.ReadLineAsync()
    if ($line.Trim()) { try { Handle (ConvertFrom-Json $line) } catch { [Console]::Error.WriteLine($_.Exception.Message + ' @ ' + $_.InvocationInfo.ScriptLineNumber) } }
  }
})
$timer.Start()
Send @{ event = 'ready'; pid = $PID }
[System.Windows.Threading.Dispatcher]::Run()
