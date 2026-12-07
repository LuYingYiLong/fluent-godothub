# winuionweb CSS 变量清单

> 由 `node_modules/winuionweb/dist-lib/style.css` 自动提取，共 **1067** 个变量名。
> 分三类：全局语义变量（`:root`）、WinUI 主题资源（`{ThemeResource}` 的目标）、组件内部变量。

## 一、全局语义变量（:root）

这些是"给应用用"的那层，命名是 kebab-case，直接写在你的 CSS 里最稳。

| 变量 | 亮色 | 暗色 |
| --- | --- | --- |
| `--accent` | `var(--accent-base)` | `` |
| `--accent-aa-fill` | `#004e8c` | `#79d2ff` |
| `--accent-aa-text` | `#fff` | `#000` |
| `--accent-base` | `#0067c0` | `#4cc2ff` |
| `--accent-border` | `#ffffff14` | `#00000023` |
| `--accent-border-accent` | `#0006` | `#ffffff14` |
| `--AccentButtonBorderBrushDefault` | `var(--accent-border)` | `var(--accent-border-accent)` |
| `--AccentButtonBorderBrushDefaultBottom` | `var(--accent-border-accent)` | `var(--accent-border)` |
| `--AccentControlElevationBorderBottomBrush` | `#0006` | `#ffffff14` |
| `--AccentControlElevationBorderBrush` | `linear-gradient(180deg, var(--accent-border) 0px, var(--accent-border-accent) 2px, var(--accent-border-accent) 100%)` | `linear-gradient(180deg, var(--accent-border-accent) 0px, var(--accent-border) 2px, var(--accent-border) 100%)` |
| `--AccentFillColorDefaultBrush` | `#0067c0` | `#4cc2ff` |
| `--AccentFillColorDisabledBrush` | `#00000038` | `#ffffff29` |
| `--AccentFillColorSecondaryBrush` | `#0067c0e6` | `#4cc2ffe6` |
| `--AccentFillColorTertiaryBrush` | `#0067c0cc` | `#4cc2ffcc` |
| `--accent-fill-disabled` | `#00000038` | `#ffffff29` |
| `--accent-hover` | `#0067c0e6` | `#60cdffe6` |
| `--accent-pressed` | `#0067c0cc` | `#60cdffcc` |
| `--accent-text` | `#fff` | `#000` |
| `--accent-text-fill-color-primary` | `#0d4897` | `#99ebff` |
| `--accent-text-secondary` | `#ffffffb3` | `#00000080` |
| `--AcrylicInAppFillColorDefaultBrush` | `var(--flyout-bg)` | `var(--flyout-bg)` |
| `--app-bg` | `#f3f3f3` | `#202020` |
| `--ButtonBorderBrushDefaultBottom` | `var(--ctrl-border-accent)` | `var(--ctrl-border)` |
| `--ButtonBorderBrushDefaultTop` | `var(--ctrl-border)` | `var(--ctrl-border-accent)` |
| `--ButtonForeground` | `var(--SystemControlForegroundBaseHighBrush)` | `var(--SystemControlForegroundBaseHighBrush)` |
| `--CardBackgroundFillColorDefaultBrush` | `#ffffffb3` | `#ffffff0d` |
| `--CardBackgroundFillColorSecondaryBrush` | `#f6f6f680` | `#ffffff08` |
| `--card-bg` | `#ffffffb3` | `#ffffff0d` |
| `--card-bg-secondary` | `#f6f6f680` | `#ffffff08` |
| `--card-stroke` | `#0000000f` | `#0000001a` |
| `--CardStrokeColorDefaultBrush` | `#0000000f` | `#00000019` |
| `--CheckBoxBorderThickness` | `1px` | `1px` |
| `--CheckBoxCheckBackgroundFillUnchecked` | `#c9ffff` | `#b31c1c1c` |
| `--ContentDialogBackground` | `var(--SolidBackgroundFillColorBaseBrush,#f3f3f3)` | `var(--SolidBackgroundFillColorBaseBrush,#202020)` |
| `--ContentDialogBorderBrush` | `var(--SurfaceStrokeColorDefaultBrush,var(--flyout-border))` | `` |
| `--ContentDialogBorderWidth` | `1px` | `` |
| `--ContentDialogButtonSpacing` | `8px` | `` |
| `--ContentDialogCommandSpaceBackground` | `#f3f3f3` | `#202020` |
| `--ContentDialogForeground` | `var(--TextFillColorPrimaryBrush,var(--text-primary))` | `var(--TextFillColorPrimaryBrush,var(--text-primary))` |
| `--ContentDialogMaxHeight` | `756px` | `` |
| `--ContentDialogMaxWidth` | `548px` | `` |
| `--ContentDialogMinHeight` | `184px` | `` |
| `--ContentDialogMinWidth` | `320px` | `` |
| `--ContentDialogPadding` | `24px` | `` |
| `--ContentDialogSeparatorBorderBrush` | `var(--CardStrokeColorDefaultBrush,var(--card-stroke))` | `` |
| `--ContentDialogSeparatorThickness` | `0 0 1px 0` | `` |
| `--ContentDialogSmokeFill` | `var(--SmokeFillColorDefaultBrush)` | `` |
| `--ContentDialogTitleMargin` | `0 0 12px 0` | `` |
| `--ContentDialogTopOverlay` | `var(--LayerFillColorAltBrush)` | `var(--LayerFillColorAltBrush)` |
| `--ControlCornerRadius` | `4px` | `4px` |
| `--ControlElevationBorderBrush` | `linear-gradient(180deg, var(--ctrl-border) 0px, var(--ctrl-border-accent) 2px, var(--ctrl-border-accent) 100%)` | `linear-gradient(180deg, var(--ctrl-border-accent) 0px, var(--ctrl-border-accent) 1px, var(--ctrl-border) 3px, var(--ctrl-border) 100%)` |
| `--ControlFastAnimationDuration` | `.167s` | `` |
| `--ControlFasterAnimationDuration` | `83ms` | `` |
| `--ControlFastOutSlowInKeySpline` | `cubic-bezier(0, 0, 0, 1)` | `` |
| `--control-fill-color-input-active` | `var(--ctrl-fill-input-active)` | `var(--ctrl-fill-input-active)` |
| `--ControlFillColorTransparentBrush` | `transparent` | `transparent` |
| `--control-fill-input-active` | `var(--ctrl-fill-input-active)` | `var(--ctrl-fill-input-active)` |
| `--ControlNormalAnimationDuration` | `.25s` | `` |
| `--ControlOnImageFillColorDefaultBrush` | `#ffffffc9` | `#1c1c1cb3` |
| `--ControlSolidFillColorDefaultBrush` | `#fff` | `#454545` |
| `--ControlStrokeColorDefaultBrush` | `#0000000f` | `#ffffff12` |
| `--ControlStrokeColorSecondaryBrush` | `#00000029` | `#ffffff18` |
| `--ControlStrongFillColorDefaultBrush` | `#00000073` | `#ffffff8a` |
| `--ControlStrongFillColorDisabledBrush` | `#00000052` | `#ffffff40` |
| `--ControlStrongStrokeColorDefaultBrush` | `#00000073` | `#ffffff8b` |
| `--ControlStrongStrokeColorDisabledBrush` | `#00000038` | `#ffffff28` |
| `--ctrl-border` | `#0000000f` | `#ffffff12` |
| `--ctrl-border-accent` | `#00000029` | `#ffffff18` |
| `--ctrl-border-rest` | `#0000000f` | `#00000012` |
| `--ctrl-elevation-bottom` | `#00000029` | `#ffffff12` |
| `--ctrl-elevation-top` | `#ffffff14` | `#ffffff18` |
| `--ctrl-fill-default` | `#ffffffb3` | `#ffffff0f` |
| `--ctrl-fill-disabled` | `#f9f9f94d` | `#ffffff0b` |
| `--ctrl-fill-input-active` | `#fff` | `#1e1e1eb3` |
| `--ctrl-fill-secondary` | `#f9f9f980` | `#ffffff15` |
| `--ctrl-fill-tertiary` | `#f9f9f94d` | `#ffffff08` |
| `--ctrl-solid-fill` | `#fff` | `#454545` |
| `--ctrl-strong-fill` | `#00000073` | `#ffffff8a` |
| `--ctrl-strong-fill-disabled` | `#00000052` | `#ffffff40` |
| `--ctrl-strong-stroke` | `#00000073` | `#ffffff8a` |
| `--ctrl-strong-stroke-disabled` | `#00000038` | `#ffffff29` |
| `--dialog-background` | `#fcfcfc` | `#2c2c2c` |
| `--dialog-button-bg` | `#f3f3f3` | `#202020` |
| `--dialog-content-bg` | `#fffffff2` | `#2b2b2b00` |
| `--dialog-divider` | `#0000000f` | `#0003` |
| `--dialog-overlay` | `var(--SmokeFillColorDefaultBrush,#0000004d)` | `var(--SmokeFillColorDefaultBrush,#0000004d)` |
| `--divider-stroke` | `var(--stroke-divider)` | `var(--stroke-divider)` |
| `--divider-stroke-color-default` | `var(--stroke-divider)` | `var(--stroke-divider)` |
| `--DividerStrokeColorDefaultBrush` | `#0000000f` | `#ffffff14` |
| `--divider-stroke-default` | `var(--stroke-divider)` | `var(--stroke-divider)` |
| `--fast-duration` | `.167s` | `` |
| `--faster-duration` | `83ms` | `` |
| `--fast-out-slow-in` | `cubic-bezier(0, 0, 0, 1)` | `` |
| `--flyout-background` | `var(--flyout-bg)` | `var(--flyout-bg)` |
| `--flyout-bg` | `#fcfcfceb` | `#2c2c2cdb` |
| `--flyout-border` | `#0000000f` | `#ffffff1a` |
| `--FlyoutContentPadding` | `15px 16px 17px 16px` | `` |
| `--FlyoutThemeMaxHeight` | `758px` | `` |
| `--FlyoutThemeMaxWidth` | `456px` | `` |
| `--FlyoutThemeMinHeight` | `40px` | `` |
| `--FlyoutThemeMinWidth` | `96px` | `` |
| `--host-flyout-bg` | `var(--flyout-bg)` | `var(--flyout-bg)` |
| `--host-nav-pane-bg` | `color-mix(in srgb, var(--app-bg) 64%, transparent)` | `color-mix(in srgb, var(--app-bg) 56%, transparent)` |
| `--layer-default` | `#ffffff80` | `#3a3a3a4d` |
| `--LayerFillColorAltBrush` | `#fff` | `#ffffff0d` |
| `--layer-fill-color-default` | `var(--layer-default)` | `var(--layer-default)` |
| `--layer-on-acrylic-fill-color-default` | `var(--layer-default)` | `var(--layer-default)` |
| `--lightningcss-dark` | `` | `initial` |
| `--lightningcss-light` | `initial` | `` |
| `--NavigationViewContentBackground` | `var(--LayerFillColorDefaultBrush,var(--layer-default))` | `var(--LayerFillColorDefaultBrush,var(--layer-default))` |
| `--NavigationViewContentGridBorderBrush` | `var(--CardStrokeColorDefaultBrush)` | `var(--CardStrokeColorDefaultBrush)` |
| `--NavigationViewItemSeparatorForeground` | `var(--DividerStrokeColorDefaultBrush)` | `var(--DividerStrokeColorDefaultBrush)` |
| `--normal-duration` | `.2s` | `` |
| `--OverlayCornerRadius` | `8px` | `` |
| `--PopupLightDismissOverlayBackground` | `var(--SmokeFillColorDefaultBrush)` | `` |
| `--radio-border` | `#00000073` | `#ffffff8a` |
| `--ScrollBarBackground` | `var(--SubtleFillColorTransparentBrush)` | `var(--SubtleFillColorTransparentBrush)` |
| `--ScrollBarBackgroundPointerOver` | `var(--SubtleFillColorTransparentBrush)` | `var(--SubtleFillColorTransparentBrush)` |
| `--ScrollBarButtonArrowForeground` | `var(--ControlStrongFillColorDefaultBrush)` | `var(--ControlStrongFillColorDefaultBrush)` |
| `--ScrollBarButtonArrowForegroundPointerOver` | `var(--TextFillColorSecondaryBrush)` | `var(--TextFillColorSecondaryBrush)` |
| `--ScrollBarButtonArrowForegroundPressed` | `var(--TextFillColorSecondaryBrush)` | `var(--TextFillColorSecondaryBrush)` |
| `--ScrollBarButtonBackground` | `var(--SubtleFillColorTransparentBrush)` | `var(--SubtleFillColorTransparentBrush)` |
| `--ScrollBarButtonBackgroundPointerOver` | `var(--SubtleFillColorSecondaryBrush)` | `var(--SubtleFillColorSecondaryBrush)` |
| `--ScrollBarButtonBackgroundPressed` | `var(--ControlStrongFillColorDefaultBrush)` | `var(--ControlStrongFillColorDefaultBrush)` |
| `--ScrollBarThumbBackground` | `var(--ControlStrongFillColorDefaultBrush)` | `var(--ControlStrongFillColorDefaultBrush)` |
| `--ScrollBarThumbBorderBrush` | `var(--ControlFillColorTransparentBrush)` | `var(--ControlFillColorTransparentBrush)` |
| `--ScrollBarThumbFillPointerOver` | `var(--ControlStrongFillColorDefaultBrush)` | `var(--ControlStrongFillColorDefaultBrush)` |
| `--ScrollBarThumbFillPressed` | `var(--ControlStrongFillColorDefaultBrush)` | `var(--ControlStrongFillColorDefaultBrush)` |
| `--ScrollBarTrackFill` | `var(--AcrylicInAppFillColorDefaultBrush)` | `var(--AcrylicInAppFillColorDefaultBrush)` |
| `--ScrollBarTrackStroke` | `var(--AcrylicInAppFillColorDefaultBrush)` | `var(--AcrylicInAppFillColorDefaultBrush)` |
| `--SmokeFillColorDefaultBrush` | `#0000004d` | `#0000004d` |
| `--SolidBackgroundFillColorBaseBrush` | `#f3f3f3` | `#202020` |
| `--SolidBackgroundFillColorTertiaryBrush` | `#f9f9f9` | `#282828` |
| `--stroke-divider` | `#0000000f` | `#ffffff14` |
| `--stroke-surface-flyout` | `#0000000f` | `#0003` |
| `--subtle-fill-color-secondary` | `var(--subtle-secondary)` | `var(--subtle-secondary)` |
| `--SubtleFillColorSecondaryBrush` | `#0000000a` | `#ffffff0f` |
| `--subtle-fill-color-tertiary` | `var(--subtle-tertiary)` | `var(--subtle-tertiary)` |
| `--SubtleFillColorTertiaryBrush` | `var(--subtle-tertiary)` | `` |
| `--SubtleFillColorTransparentBrush` | `transparent` | `transparent` |
| `--subtle-pressed` | `#0000000f` | `#ffffff08` |
| `--subtle-secondary` | `#0000000a` | `#ffffff0f` |
| `--subtle-tertiary` | `#00000006` | `#ffffff0b` |
| `--subtle-transparent` | `transparent` | `transparent` |
| `--SurfaceStrokeColorDefaultBrush` | `#75757566` | `#75757566` |
| `--surface-stroke-color-flyout` | `var(--stroke-surface-flyout)` | `var(--stroke-surface-flyout)` |
| `--SurfaceStrokeColorFlyoutBrush` | `#0000000f` | `#0003` |
| `--SystemAccentColor` | `var(--accent-base)` | `var(--accent-base)` |
| `--SystemBaseHighColor` | `#000` | `#fff` |
| `--SystemBaseLowColor` | `#0003` | `#fff3` |
| `--SystemChromeLowColor` | `#f2f2f2` | `#171717` |
| `--SystemChromeMediumColor` | `#e6e6e6` | `#1f1f1f` |
| `--SystemChromeWhiteColor` | `#fff` | `#fff` |
| `--SystemControlBackgroundAccentBrush` | `var(--SystemAccentColor)` | `var(--SystemAccentColor)` |
| `--SystemControlBackgroundBaseLowBrush` | `var(--SystemBaseLowColor)` | `var(--SystemBaseLowColor)` |
| `--SystemControlBackgroundBaseMediumBrush` | `#fff9` | `#0009` |
| `--SystemControlBackgroundChromeMediumBrush` | `var(--SystemChromeMediumColor)` | `var(--SystemChromeMediumColor)` |
| `--SystemControlDisabledBaseMediumLowBrush` | `#0006` | `#fff6` |
| `--SystemControlForegroundAltHighBrush` | `#fff` | `#000` |
| `--SystemControlForegroundBaseHighBrush` | `var(--SystemBaseHighColor)` | `var(--SystemBaseHighColor)` |
| `--SystemControlForegroundBaseMediumBrush` | `#0009` | `#fff9` |
| `--SystemControlForegroundChromeWhiteBrush` | `var(--SystemChromeWhiteColor)` | `var(--SystemChromeWhiteColor)` |
| `--SystemControlHighlightAltBaseHighBrush` | `#000` | `#fff` |
| `--SystemControlHighlightAltBaseMediumHighBrush` | `#000c` | `#fffc` |
| `--SystemControlPageTextBaseMediumBrush` | `#0009` | `#fff9` |
| `--SystemFillColorAttentionBackgroundBrush` | `#f6f6f680` | `#ffffff08` |
| `--SystemFillColorAttentionBrush` | `#0067c0` | `#4cc2ff` |
| `--SystemFillColorCautionBackgroundBrush` | `#fff4ce` | `#433519` |
| `--SystemFillColorCautionBrush` | `#9d5d00` | `#fce100` |
| `--SystemFillColorCriticalBackgroundBrush` | `#fde7e9` | `#442726` |
| `--SystemFillColorCriticalBrush` | `#c42b1c` | `#ff99a4` |
| `--SystemFillColorSolidNeutralBackgroundBrush` | `#f3f3f3` | `#2e2e2e` |
| `--SystemFillColorSolidNeutralBrush` | `#8a8a8a` | `#9d9d9d` |
| `--SystemFillColorSuccessBackgroundBrush` | `#dff6dd` | `#393d1b` |
| `--SystemFillColorSuccessBrush` | `#0f7b0f` | `#6ccb5f` |
| `--TeachingTipAlternateCloseButtonBackground` | `transparent` | `` |
| `--TeachingTipAlternateCloseButtonBackgroundDisabled` | `var(--SubtleFillColorTransparentBrush,transparent)` | `` |
| `--TeachingTipAlternateCloseButtonBackgroundPointerOver` | `var(--SubtleFillColorSecondaryBrush,var(--subtle-secondary))` | `` |
| `--TeachingTipAlternateCloseButtonBackgroundPressed` | `var(--SubtleFillColorTertiaryBrush,var(--subtle-tertiary))` | `` |
| `--TeachingTipAlternateCloseButtonBorderBrush` | `transparent` | `` |
| `--TeachingTipAlternateCloseButtonBorderBrushDisabled` | `var(--SubtleFillColorTransparentBrush,transparent)` | `` |
| `--TeachingTipAlternateCloseButtonBorderBrushPointerOver` | `var(--SubtleFillColorSecondaryBrush,var(--subtle-secondary))` | `` |
| `--TeachingTipAlternateCloseButtonBorderBrushPressed` | `var(--SubtleFillColorTertiaryBrush,var(--subtle-tertiary))` | `` |
| `--TeachingTipAlternateCloseButtonBorderThickness` | `1px` | `` |
| `--TeachingTipAlternateCloseButtonForeground` | `var(--TextFillColorPrimaryBrush,var(--text-primary))` | `` |
| `--TeachingTipAlternateCloseButtonForegroundDisabled` | `var(--TextFillColorDisabledBrush,var(--text-disabled))` | `` |
| `--TeachingTipAlternateCloseButtonForegroundPointerOver` | `var(--TextFillColorPrimaryBrush,var(--text-primary))` | `` |
| `--TeachingTipAlternateCloseButtonForegroundPressed` | `var(--TextFillColorSecondaryBrush,var(--text-secondary))` | `` |
| `--TeachingTipAlternateCloseButtonGlyphSize` | `16px` | `` |
| `--TeachingTipAlternateCloseButtonSize` | `40px` | `` |
| `--TeachingTipBackgroundBrush` | `var(--SolidBackgroundFillColorTertiaryBrush,#f9f9f9)` | `#282828` |
| `--TeachingTipBorderBrush` | `var(--SurfaceStrokeColorDefaultBrush,var(--ControlStrokeColorDefaultBrush,var(--flyout-border)))` | `` |
| `--TeachingTipBorderThickness` | `1px` | `` |
| `--TeachingTipButtonPanelMargin` | `12px 0 0` | `` |
| `--TeachingTipContentMargin` | `12px` | `` |
| `--TeachingTipForegroundBrush` | `var(--TextFillColorPrimaryBrush,var(--text-primary))` | `` |
| `--TeachingTipIconPresenterMarginWithIcon` | `0 12px 0 0` | `` |
| `--TeachingTipIconPresenterMarginWithoutIcon` | `0` | `` |
| `--TeachingTipLeftButtonMargin` | `12px 4px 0 0` | `` |
| `--TeachingTipMainContentAbsentMargin` | `0` | `` |
| `--TeachingTipMainContentPresentMargin` | `12px 0 0` | `` |
| `--TeachingTipMaxHeight` | `520px` | `` |
| `--TeachingTipMaxWidth` | `336px` | `` |
| `--TeachingTipMinHeight` | `40px` | `` |
| `--TeachingTipMinWidth` | `320px` | `` |
| `--TeachingTipRightButtonMargin` | `12px 0 0 4px` | `` |
| `--TeachingTipSubtitleForegroundBrush` | `var(--TextFillColorPrimaryBrush,var(--text-primary))` | `` |
| `--TeachingTipTailMargin` | `10px` | `` |
| `--TeachingTipTailShortSideLength` | `8px` | `` |
| `--TeachingTipTitleForegroundBrush` | `var(--TextFillColorPrimaryBrush,var(--text-primary))` | `` |
| `--TeachingTipTitleStackPanelMarginWithFooterCloseButton` | `0` | `` |
| `--TeachingTipTitleStackPanelMarginWithHeaderCloseButton` | `0 28px 0 0` | `` |
| `--TeachingTipTopHighlightBrush` | `#fff9` | `#ffffff0d` |
| `--TeachingTipTopHighlightHeight` | `1px` | `` |
| `--TeachingTipTransientBackground` | `var(--AcrylicInAppFillColorDefaultBrush,var(--flyout-bg))` | `` |
| `--TextControlBorderBrush` | `var(--ControlStrokeColorSecondaryBrush)` | `var(--ControlStrokeColorSecondaryBrush)` |
| `--TextControlElevationBorderBrush` | `linear-gradient(180deg, var(--ControlStrokeColorSecondaryBrush) 0px, var(--ControlStrokeColorDefaultBrush) 2px, var(--ControlStrokeColorDefaultBrush) 100%)` | `linear-gradient(180deg, var(--ControlStrokeColorSecondaryBrush) 0px, var(--ControlStrokeColorDefaultBrush) 2px, var(--ControlStrokeColorDefaultBrush) 100%)` |
| `--text-disabled` | `#0000005c` | `#ffffff5c` |
| `--TextFillColorDisabledBrush` | `#0000005c` | `#ffffff5c` |
| `--TextFillColorInverseBrush` | `#fff` | `#000000e3` |
| `--TextFillColorPrimaryBrush` | `#000000e3` | `#fff` |
| `--TextFillColorSecondaryBrush` | `#0000009e` | `#ffffffc4` |
| `--TextOnAccentFillColorDisabledBrush` | `#fff` | `#ffffff87` |
| `--TextOnAccentFillColorPrimaryBrush` | `#fff` | `#000` |
| `--TextOnAccentFillColorSecondaryBrush` | `#ffffffb3` | `#00000080` |
| `--text-primary` | `#000000e3` | `#fff` |
| `--text-secondary` | `#0000009e` | `#ffffffc4` |
| `--text-tertiary` | `#00000073` | `#ffffff87` |
| `--toggle-border` | `#00000073` | `#ffffff8a` |
| `--toggle-on-thumb` | `#fff` | `#000` |
| `--toggle-thumb` | `#0000009c` | `#ffffffc9` |
| `--toggle-thumb-hover` | `#000000e3` | `#fff` |
| `--ToolTipBackgroundBrush` | `var(--AcrylicInAppFillColorDefaultBrush)` | `var(--AcrylicInAppFillColorDefaultBrush)` |
| `--ToolTipBorderBrush` | `var(--SurfaceStrokeColorFlyoutBrush,var(--surface-stroke-color-flyout))` | `var(--SurfaceStrokeColorFlyoutBrush,var(--surface-stroke-color-flyout))` |
| `--ToolTipForegroundBrush` | `var(--TextFillColorPrimaryBrush)` | `var(--TextFillColorPrimaryBrush)` |

## 二、WinUI 主题资源变量

`{ThemeResource Xxx}` / `{StaticResource Xxx}` 最终都会解析成这里的 `var(--Xxx)`。命名是 PascalCase，由 WinUI-on-Web 从 Windows 的资源名直接映射过来。

| 变量 | 亮色 | 暗色 | 高对比 |
| --- | --- | --- | --- |
| `--AccentButtonBackground` | `var(--AccentFillColorDefaultBrush)` | `var(--AccentFillColorDefaultBrush)` | `var(--SystemControlHighlightAccentBrush,Highlight)` |
| `--AccentButtonBackgroundDisabled` | `var(--AccentFillColorDisabledBrush)` | `var(--AccentFillColorDisabledBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--AccentButtonBackgroundPointerOver` | `var(--AccentFillColorSecondaryBrush)` | `var(--AccentFillColorSecondaryBrush)` | `var(--SystemControlForegroundAccentBrush,Highlight)` |
| `--AccentButtonBackgroundPressed` | `var(--AccentFillColorTertiaryBrush)` | `var(--AccentFillColorTertiaryBrush)` | `var(--SystemControlBackgroundBaseMediumLowBrush,ButtonFace)` |
| `--AccentButtonBorderBrush` | `var(--ButtonAccentControlElevationBorderBrush)` | `var(--ButtonAccentControlElevationBorderBrush)` | `var(--SystemControlHighlightAccentBrush,Highlight)` |
| `--AccentButtonBorderBrushDisabled` | `var(--ControlFillColorTransparentBrush)` | `var(--ControlFillColorTransparentBrush)` | `var(--SystemControlDisabledTransparentBrush,transparent)` |
| `--AccentButtonBorderBrushPointerOver` | `var(--ButtonAccentControlElevationBorderBrush)` | `var(--ButtonAccentControlElevationBorderBrush)` | `var(--SystemControlHighlightBaseMediumLowBrush,Highlight)` |
| `--AccentButtonBorderBrushPressed` | `var(--ControlFillColorTransparentBrush)` | `var(--ControlFillColorTransparentBrush)` | `var(--SystemControlHighlightTransparentBrush,transparent)` |
| `--AccentButtonForeground` | `var(--TextOnAccentFillColorPrimaryBrush)` | `var(--TextOnAccentFillColorPrimaryBrush)` | `var(--SystemControlHighlightAltAccentBrush,HighlightText)` |
| `--AccentButtonForegroundDisabled` | `var(--TextOnAccentFillColorDisabled,var(--TextOnAccentFillColorDisabledBrush))` | `var(--TextOnAccentFillColorDisabled,var(--TextOnAccentFillColorDisabledBrush))` | `var(--SystemControlDisabledBaseMediumLowBrush,GrayText)` |
| `--AccentButtonForegroundPointerOver` | `var(--TextOnAccentFillColorPrimaryBrush)` | `var(--TextOnAccentFillColorPrimaryBrush)` | `var(--SystemControlBackgroundChromeWhiteBrush,HighlightText)` |
| `--AccentButtonForegroundPressed` | `var(--TextOnAccentFillColorSecondaryBrush)` | `var(--TextOnAccentFillColorSecondaryBrush)` | `var(--SystemControlHighlightBaseHighBrush,HighlightText)` |
| `--ButtonAccentControlElevationBorderBrush` | `linear-gradient(0deg, #0006 .99px, #ffffff14 3px)` | `linear-gradient(0deg, #00000023 .99px, #ffffff14 3px)` | `var(--SystemColorWindowTextColor,CanvasText)` |
| `--ButtonBackground` | `var(--ControlFillColorDefaultBrush)` | `var(--ControlFillColorDefaultBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--ButtonBackgroundDisabled` | `var(--ControlFillColorDisabledBrush)` | `var(--ControlFillColorDisabledBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--ButtonBackgroundPointerOver` | `var(--ControlFillColorSecondaryBrush)` | `var(--ControlFillColorSecondaryBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--ButtonBackgroundPressed` | `var(--ControlFillColorTertiaryBrush)` | `var(--ControlFillColorTertiaryBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--ButtonBackgroundThemeBrush` | `#b6b6b6b3` | `transparent` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--ButtonBorderBrush` | `var(--ButtonControlElevationBorderBrush)` | `var(--ButtonControlElevationBorderBrush)` | `var(--SystemControlForegroundTransparentBrush,transparent)` |
| `--ButtonBorderBrushDisabled` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--SystemControlDisabledTransparentBrush,transparent)` |
| `--ButtonBorderBrushPointerOver` | `var(--ButtonControlElevationBorderBrush)` | `var(--ButtonControlElevationBorderBrush)` | `var(--SystemColorHighlightColorBrush,Highlight)` |
| `--ButtonBorderBrushPressed` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--ButtonBorderThemeBrush` | `#0003` | `#fff` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--ButtonControlElevationBorderBrush` | `linear-gradient(0deg, #00000029 .99px, #0000000f 3px)` | `linear-gradient(180deg, #ffffff18 .99px, #ffffff12 3px)` | `var(--SystemColorWindowTextColor,CanvasText)` |
| `--ButtonControlStrokeColorDefaultBrush` | `#0000000f` | `#ffffff12` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--ButtonDisabledBackgroundThemeBrush` | `#cacaca66` | `transparent` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--ButtonDisabledBorderThemeBrush` | `#0000001a` | `#fff6` | `var(--SystemColorGrayTextColor,GrayText)` |
| `--ButtonDisabledForegroundThemeBrush` | `#0006` | `#fff6` | `var(--SystemColorGrayTextColor,GrayText)` |
| `--ButtonForeground` | `var(--TextFillColorPrimaryBrush)` | `var(--TextFillColorPrimaryBrush)` | `var(--SystemColorButtonTextColorBrush,ButtonText)` |
| `--ButtonForegroundDisabled` | `var(--TextFillColorDisabledBrush)` | `var(--TextFillColorDisabledBrush)` | `var(--SystemControlDisabledBaseMediumLowBrush,GrayText)` |
| `--ButtonForegroundPointerOver` | `var(--TextFillColorPrimaryBrush)` | `var(--TextFillColorPrimaryBrush)` | `var(--SystemControlHighlightBaseHighBrush,HighlightText)` |
| `--ButtonForegroundPressed` | `var(--TextFillColorSecondaryBrush)` | `var(--TextFillColorSecondaryBrush)` | `var(--SystemControlHighlightBaseHighBrush,HighlightText)` |
| `--ButtonForegroundThemeBrush` | `#000` | `#fff` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--ButtonPointerOverBackgroundThemeBrush` | `#cdcdcdd1` | `#ffffff21` | `var(--SystemColorHighlightColor,Highlight)` |
| `--ButtonPointerOverForegroundThemeBrush` | `#000` | `#fff` | `var(--SystemColorHighlightTextColor,HighlightText)` |
| `--ButtonPressedBackgroundThemeBrush` | `#000` | `#fff` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--ButtonPressedForegroundThemeBrush` | `#fff` | `#000` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--ControlFillColorDefaultBrush` | `#ffffffb3` | `#ffffff0f` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--ControlFillColorDisabledBrush` | `#f9f9f94d` | `#ffffff0b` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--ControlFillColorSecondaryBrush` | `#f9f9f980` | `#ffffff15` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--ControlFillColorTertiaryBrush` | `#f9f9f94d` | `#ffffff08` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--ControlFillColorTransparentBrush` | `#fff0` | `#fff0` | `transparent` |
| `--HyperlinkButtonBackground` | `var(--SubtleFillColorTransparentBrush)` | `var(--SubtleFillColorTransparentBrush)` | `var(--SystemControlPageBackgroundTransparentBrush,transparent)` |
| `--HyperlinkButtonBackgroundDisabled` | `var(--SubtleFillColorDisabledBrush,transparent)` | `var(--SubtleFillColorDisabledBrush,transparent)` | `var(--SystemControlPageBackgroundTransparentBrush,transparent)` |
| `--HyperlinkButtonBackgroundPointerOver` | `var(--SubtleFillColorSecondaryBrush)` | `var(--SubtleFillColorSecondaryBrush)` | `var(--SystemControlPageBackgroundTransparentBrush,transparent)` |
| `--HyperlinkButtonBackgroundPressed` | `var(--SubtleFillColorTertiaryBrush)` | `var(--SubtleFillColorTertiaryBrush)` | `var(--SystemControlPageBackgroundTransparentBrush,transparent)` |
| `--HyperlinkButtonBorderBrush` | `var(--SubtleFillColorTransparentBrush)` | `var(--SubtleFillColorTransparentBrush)` | `var(--SystemControlTransparentBrush,transparent)` |
| `--HyperlinkButtonBorderBrushDisabled` | `var(--SubtleFillColorTransparentBrush)` | `var(--SubtleFillColorTransparentBrush)` | `var(--SystemControlTransparentBrush,transparent)` |
| `--HyperlinkButtonBorderBrushPointerOver` | `var(--SubtleFillColorTransparentBrush)` | `var(--SubtleFillColorTransparentBrush)` | `var(--SystemControlTransparentBrush,transparent)` |
| `--HyperlinkButtonBorderBrushPressed` | `var(--SubtleFillColorTransparentBrush)` | `var(--SubtleFillColorTransparentBrush)` | `var(--SystemControlTransparentBrush,transparent)` |
| `--HyperlinkButtonForeground` | `var(--AccentTextFillColorPrimaryBrush)` | `var(--AccentTextFillColorPrimaryBrush)` | `var(--SystemControlHyperlinkTextBrush,LinkText)` |
| `--HyperlinkButtonForegroundDisabled` | `var(--AccentTextFillColorDisabledBrush)` | `var(--AccentTextFillColorDisabledBrush)` | `var(--SystemControlDisabledBaseMediumLowBrush,GrayText)` |
| `--HyperlinkButtonForegroundPointerOver` | `var(--AccentTextFillColorSecondaryBrush)` | `var(--AccentTextFillColorSecondaryBrush)` | `var(--SystemControlPageTextBaseMediumBrush,CanvasText)` |
| `--HyperlinkButtonForegroundPressed` | `var(--AccentTextFillColorTertiaryBrush)` | `var(--AccentTextFillColorTertiaryBrush)` | `var(--SystemControlHighlightBaseMediumLowBrush,Highlight)` |
| `--RepeatButtonBackground` | `var(--ControlFillColorDefaultBrush)` | `var(--ControlFillColorDefaultBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--RepeatButtonBackgroundDisabled` | `var(--ControlFillColorDisabledBrush)` | `var(--ControlFillColorDisabledBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--RepeatButtonBackgroundPointerOver` | `var(--ControlFillColorSecondaryBrush)` | `var(--ControlFillColorSecondaryBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--RepeatButtonBackgroundPressed` | `var(--ControlFillColorTertiaryBrush)` | `var(--ControlFillColorTertiaryBrush)` | `var(--SystemControlBackgroundBaseMediumLowBrush,ButtonFace)` |
| `--RepeatButtonBorderBrush` | `var(--ButtonControlElevationBorderBrush)` | `var(--ButtonControlElevationBorderBrush)` | `var(--SystemControlForegroundTransparentBrush,transparent)` |
| `--RepeatButtonBorderBrushDisabled` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--SystemControlDisabledTransparentBrush,transparent)` |
| `--RepeatButtonBorderBrushPointerOver` | `var(--ButtonControlElevationBorderBrush)` | `var(--ButtonControlElevationBorderBrush)` | `var(--SystemControlHighlightBaseMediumLowBrush,Highlight)` |
| `--RepeatButtonBorderBrushPressed` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--SystemControlHighlightTransparentBrush,transparent)` |
| `--RepeatButtonBorderThemeBrush` | `#0003` | `#fff` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--RepeatButtonDisabledBackgroundThemeBrush` | `#cacaca66` | `transparent` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--RepeatButtonDisabledBorderThemeBrush` | `#0000001a` | `#fff6` | `var(--SystemColorGrayTextColor,GrayText)` |
| `--RepeatButtonDisabledForegroundThemeBrush` | `#0006` | `#fff6` | `var(--SystemColorGrayTextColor,GrayText)` |
| `--RepeatButtonForeground` | `var(--TextFillColorPrimaryBrush)` | `var(--TextFillColorPrimaryBrush)` | `var(--SystemControlForegroundBaseHighBrush,ButtonText)` |
| `--RepeatButtonForegroundDisabled` | `var(--TextFillColorDisabledBrush)` | `var(--TextFillColorDisabledBrush)` | `var(--SystemControlDisabledBaseMediumLowBrush,GrayText)` |
| `--RepeatButtonForegroundPointerOver` | `var(--TextFillColorPrimaryBrush)` | `var(--TextFillColorPrimaryBrush)` | `var(--SystemControlHighlightBaseHighBrush,HighlightText)` |
| `--RepeatButtonForegroundPressed` | `var(--TextFillColorSecondaryBrush)` | `var(--TextFillColorSecondaryBrush)` | `var(--SystemControlHighlightBaseHighBrush,HighlightText)` |
| `--RepeatButtonForegroundThemeBrush` | `#000` | `#fff` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--RepeatButtonPointerOverBackgroundThemeBrush` | `#cdcdcdd1` | `#ffffff21` | `var(--SystemColorHighlightColor,Highlight)` |
| `--RepeatButtonPointerOverForegroundThemeBrush` | `#000` | `#fff` | `var(--SystemColorHighlightTextColor,HighlightText)` |
| `--RepeatButtonPressedBackgroundThemeBrush` | `#000` | `#fff` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--RepeatButtonPressedForegroundThemeBrush` | `#fff` | `#000` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--SplitButtonBackground` | `var(--ControlFillColorDefaultBrush)` | `var(--ControlFillColorDefaultBrush)` | `var(--SystemColorButtonFaceColorBrush,ButtonFace)` |
| `--SplitButtonBackgroundChecked` | `var(--AccentFillColorDefaultBrush)` | `var(--AccentFillColorDefaultBrush)` | `var(--SystemColorHighlightColorBrush,Highlight)` |
| `--SplitButtonBackgroundCheckedDisabled` | `var(--AccentFillColorDisabledBrush)` | `var(--AccentFillColorDisabledBrush)` | `var(--SystemColorGrayTextColorBrush,GrayText)` |
| `--SplitButtonBackgroundCheckedPointerOver` | `var(--AccentFillColorSecondaryBrush)` | `var(--AccentFillColorSecondaryBrush)` | `var(--SystemColorButtonTextColorBrush,ButtonText)` |
| `--SplitButtonBackgroundCheckedPressed` | `var(--AccentFillColorTertiaryBrush)` | `var(--AccentFillColorTertiaryBrush)` | `var(--SystemColorButtonFaceColorBrush,ButtonFace)` |
| `--SplitButtonBackgroundDisabled` | `var(--ControlFillColorDisabledBrush)` | `var(--ControlFillColorDisabledBrush)` | `var(--SystemColorWindowColorBrush,Canvas)` |
| `--SplitButtonBackgroundPointerOver` | `var(--ControlFillColorSecondaryBrush)` | `var(--ControlFillColorSecondaryBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--SplitButtonBackgroundPressed` | `var(--ControlFillColorTertiaryBrush)` | `var(--ControlFillColorTertiaryBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--SplitButtonBorderBrush` | `var(--ButtonControlElevationBorderBrush)` | `var(--ButtonControlElevationBorderBrush)` | `var(--SystemControlForegroundTransparentBrush,transparent)` |
| `--SplitButtonBorderBrushChecked` | `var(--ButtonAccentControlElevationBorderBrush)` | `var(--ButtonAccentControlElevationBorderBrush)` | `var(--SystemColorButtonTextColorBrush,ButtonText)` |
| `--SplitButtonBorderBrushCheckedDisabled` | `var(--ControlFillColorTransparentBrush)` | `var(--ControlFillColorTransparentBrush)` | `var(--SystemColorGrayTextColorBrush,GrayText)` |
| `--SplitButtonBorderBrushCheckedDivider` | `var(--ControlStrokeColorOnAccentTertiaryBrush)` | `var(--ControlStrokeColorOnAccentTertiaryBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--SplitButtonBorderBrushCheckedPointerOver` | `var(--ButtonAccentControlElevationBorderBrush)` | `var(--ButtonAccentControlElevationBorderBrush)` | `var(--SystemColorButtonTextColorBrush,ButtonText)` |
| `--SplitButtonBorderBrushCheckedPressed` | `var(--ControlFillColorTransparentBrush)` | `var(--ControlFillColorTransparentBrush)` | `var(--SystemColorButtonFaceColorBrush,ButtonFace)` |
| `--SplitButtonBorderBrushDisabled` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--SystemControlDisabledTransparentBrush,transparent)` |
| `--SplitButtonBorderBrushDivider` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--SystemControlDisabledBaseMediumLowBrush,GrayText)` |
| `--SplitButtonBorderBrushPointerOver` | `var(--ButtonControlElevationBorderBrush)` | `var(--ButtonControlElevationBorderBrush)` | `var(--SystemColorHighlightColorBrush,Highlight)` |
| `--SplitButtonBorderBrushPressed` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--SplitButtonForeground` | `var(--TextFillColorPrimaryBrush)` | `var(--TextFillColorPrimaryBrush)` | `var(--SystemColorButtonTextColorBrush,ButtonText)` |
| `--SplitButtonForegroundChecked` | `var(--TextOnAccentFillColorPrimaryBrush)` | `var(--TextOnAccentFillColorPrimaryBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--SplitButtonForegroundCheckedDisabled` | `var(--TextFillColorDisabledBrush)` | `var(--TextFillColorDisabledBrush)` | `var(--SystemColorWindowColorBrush,Canvas)` |
| `--SplitButtonForegroundCheckedPointerOver` | `var(--TextOnAccentFillColorPrimaryBrush)` | `var(--TextOnAccentFillColorPrimaryBrush)` | `var(--SystemColorButtonFaceColorBrush,ButtonFace)` |
| `--SplitButtonForegroundCheckedPressed` | `var(--TextOnAccentFillColorSecondaryBrush)` | `var(--TextOnAccentFillColorSecondaryBrush)` | `var(--SystemColorButtonTextColorBrush,ButtonText)` |
| `--SplitButtonForegroundDisabled` | `var(--TextFillColorDisabledBrush)` | `var(--TextFillColorDisabledBrush)` | `var(--SystemColorGrayTextColorBrush,GrayText)` |
| `--SplitButtonForegroundPointerOver` | `var(--TextFillColorPrimaryBrush)` | `var(--TextFillColorPrimaryBrush)` | `var(--SystemColorHighlightColorBrush,Highlight)` |
| `--SplitButtonForegroundPressed` | `var(--TextFillColorSecondaryBrush)` | `var(--TextFillColorSecondaryBrush)` | `var(--SystemColorHighlightColorBrush,Highlight)` |
| `--SplitButtonForegroundSecondary` | `var(--TextFillColorSecondaryBrush)` | `var(--TextFillColorSecondaryBrush)` | `var(--SystemColorButtonTextColorBrush,ButtonText)` |
| `--SplitButtonForegroundSecondaryPressed` | `var(--TextFillColorTertiaryBrush)` | `var(--TextFillColorTertiaryBrush)` | `var(--SystemColorHighlightColorBrush,Highlight)` |
| `--SplitButtonInAppBarUnfocusedPointerOver` | `var(--SubtleFillColorTertiaryBrush)` | `var(--SubtleFillColorTertiaryBrush)` | `var(--SystemColorButtonFaceColorBrush,ButtonFace)` |
| `--SubtleButtonBackground` | `var(--SubtleFillColorTransparentBrush)` | `var(--SubtleFillColorTransparentBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--SubtleButtonBackgroundDisabled` | `var(--SubtleFillColorTransparentBrush)` | `var(--SubtleFillColorTransparentBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--SubtleButtonBackgroundPointerOver` | `var(--SubtleFillColorSecondaryBrush)` | `var(--SubtleFillColorSecondaryBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--SubtleButtonBackgroundPressed` | `var(--SubtleFillColorTertiaryBrush)` | `var(--SubtleFillColorTertiaryBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--SubtleButtonBorderBrush` | `var(--SubtleFillColorTransparentBrush)` | `var(--SubtleFillColorTransparentBrush)` | `var(--SystemControlForegroundTransparentBrush,transparent)` |
| `--SubtleButtonBorderBrushDisabled` | `var(--SubtleFillColorTransparentBrush)` | `var(--SubtleFillColorTransparentBrush)` | `var(--SystemControlDisabledTransparentBrush,transparent)` |
| `--SubtleButtonBorderBrushPointerOver` | `var(--SubtleFillColorSecondaryBrush)` | `var(--SubtleFillColorSecondaryBrush)` | `var(--SystemColorHighlightColorBrush,Highlight)` |
| `--SubtleButtonBorderBrushPressed` | `var(--SubtleFillColorTertiaryBrush)` | `var(--SubtleFillColorTertiaryBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--SubtleButtonForeground` | `var(--TextFillColorPrimaryBrush)` | `var(--TextFillColorPrimaryBrush)` | `var(--SystemColorButtonTextColorBrush,ButtonText)` |
| `--SubtleButtonForegroundDisabled` | `var(--TextFillColorDisabledBrush)` | `var(--TextFillColorDisabledBrush)` | `var(--SystemControlDisabledBaseMediumLowBrush,GrayText)` |
| `--SubtleButtonForegroundPointerOver` | `var(--TextFillColorPrimaryBrush)` | `var(--TextFillColorPrimaryBrush)` | `var(--SystemControlHighlightBaseHighBrush,HighlightText)` |
| `--SubtleButtonForegroundPressed` | `var(--TextFillColorSecondaryBrush)` | `var(--TextFillColorSecondaryBrush)` | `var(--SystemControlHighlightBaseHighBrush,HighlightText)` |
| `--SubtleFillColorDisabledBrush` | `#fff0` | `#fff0` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--SubtleFillColorSecondaryBrush` | `#00000009` | `#ffffff0f` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--SubtleFillColorTertiaryBrush` | `#00000006` | `#ffffff0a` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--SubtleFillColorTransparentBrush` | `#fff0` | `#fff0` | `transparent` |
| `--TextFillColorDisabledBrush` | `#0000005c` | `#ffffff5d` | `var(--SystemColorGrayTextColor,GrayText)` |
| `--TextFillColorPrimaryBrush` | `#000000e4` | `#fff` | `var(--SystemColorWindowTextColor,CanvasText)` |
| `--TextFillColorSecondaryBrush` | `#0000009e` | `#ffffffc5` | `var(--SystemColorWindowTextColor,CanvasText)` |
| `--TextFillColorTertiaryBrush` | `#00000072` | `#ffffff87` | `var(--SystemColorWindowTextColor,CanvasText)` |
| `--ToggleButtonBackground` | `var(--ControlFillColorDefaultBrush)` | `var(--ControlFillColorDefaultBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--ToggleButtonBackgroundChecked` | `var(--AccentFillColorDefaultBrush)` | `var(--AccentFillColorDefaultBrush)` | `var(--SystemControlHighlightAccentBrush,Highlight)` |
| `--ToggleButtonBackgroundCheckedDisabled` | `var(--AccentFillColorDisabledBrush)` | `var(--AccentFillColorDisabledBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--ToggleButtonBackgroundCheckedPointerOver` | `var(--AccentFillColorSecondaryBrush)` | `var(--AccentFillColorSecondaryBrush)` | `var(--SystemColorButtonTextColorBrush,ButtonText)` |
| `--ToggleButtonBackgroundCheckedPressed` | `var(--AccentFillColorTertiaryBrush)` | `var(--AccentFillColorTertiaryBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--ToggleButtonBackgroundDisabled` | `var(--ControlFillColorDisabledBrush)` | `var(--ControlFillColorDisabledBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--ToggleButtonBackgroundIndeterminate` | `var(--ControlFillColorDefaultBrush)` | `var(--ControlFillColorDefaultBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--ToggleButtonBackgroundIndeterminateDisabled` | `var(--ControlFillColorDisabledBrush)` | `var(--ControlFillColorDisabledBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--ToggleButtonBackgroundIndeterminatePointerOver` | `var(--ControlFillColorSecondaryBrush)` | `var(--ControlFillColorSecondaryBrush)` | `var(--SystemControlBackgroundBaseLowBrush,Canvas)` |
| `--ToggleButtonBackgroundIndeterminatePressed` | `var(--ControlFillColorTertiaryBrush)` | `var(--ControlFillColorTertiaryBrush)` | `var(--SystemControlBackgroundBaseMediumLowBrush,ButtonFace)` |
| `--ToggleButtonBackgroundPointerOver` | `var(--ControlFillColorSecondaryBrush)` | `var(--ControlFillColorSecondaryBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--ToggleButtonBackgroundPressed` | `var(--ControlFillColorTertiaryBrush)` | `var(--ControlFillColorTertiaryBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--ToggleButtonBackgroundThemeBrush` | `transparent` | `transparent` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--ToggleButtonBorderBrush` | `var(--ButtonControlElevationBorderBrush)` | `var(--ButtonControlElevationBorderBrush)` | `var(--SystemControlForegroundTransparentBrush,transparent)` |
| `--ToggleButtonBorderBrushChecked` | `var(--ButtonAccentControlElevationBorderBrush)` | `var(--ButtonAccentControlElevationBorderBrush)` | `var(--SystemControlHighlightAltTransparentBrush,transparent)` |
| `--ToggleButtonBorderBrushCheckedDisabled` | `var(--ControlFillColorTransparentBrush)` | `var(--ControlFillColorTransparentBrush)` | `var(--SystemControlDisabledTransparentBrush,transparent)` |
| `--ToggleButtonBorderBrushCheckedPointerOver` | `var(--ButtonAccentControlElevationBorderBrush)` | `var(--ButtonAccentControlElevationBorderBrush)` | `var(--SystemColorButtonTextColorBrush,ButtonText)` |
| `--ToggleButtonBorderBrushCheckedPressed` | `var(--ControlFillColorTransparentBrush)` | `var(--ControlFillColorTransparentBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--ToggleButtonBorderBrushDisabled` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--SystemControlDisabledTransparentBrush,transparent)` |
| `--ToggleButtonBorderBrushIndeterminate` | `var(--ButtonControlElevationBorderBrush)` | `var(--ButtonControlElevationBorderBrush)` | `var(--SystemControlForegroundTransparentBrush,transparent)` |
| `--ToggleButtonBorderBrushIndeterminateDisabled` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--SystemControlDisabledTransparentBrush,transparent)` |
| `--ToggleButtonBorderBrushIndeterminatePointerOver` | `var(--ButtonControlElevationBorderBrush)` | `var(--ButtonControlElevationBorderBrush)` | `var(--SystemControlHighlightBaseMediumLowBrush,Highlight)` |
| `--ToggleButtonBorderBrushIndeterminatePressed` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--SystemControlHighlightTransparentBrush,transparent)` |
| `--ToggleButtonBorderBrushPointerOver` | `var(--ButtonControlElevationBorderBrush)` | `var(--ButtonControlElevationBorderBrush)` | `var(--SystemControlHighlightBaseMediumLowBrush,Highlight)` |
| `--ToggleButtonBorderBrushPressed` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--ButtonControlStrokeColorDefaultBrush)` | `var(--SystemColorHighlightTextColorBrush,HighlightText)` |
| `--ToggleButtonBorderThemeBrush` | `#000` | `#fff` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--ToggleButtonCheckedBackgroundThemeBrush` | `#000` | `#fff` | `var(--SystemColorHighlightColor,Highlight)` |
| `--ToggleButtonCheckedBorderThemeBrush` | `#000` | `#fff` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--ToggleButtonCheckedDisabledBackgroundThemeBrush` | `#0006` | `#fff6` | `var(--SystemColorGrayTextColor,GrayText)` |
| `--ToggleButtonCheckedDisabledForegroundThemeBrush` | `#fff` | `#000` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--ToggleButtonCheckedForegroundThemeBrush` | `#fff` | `#000` | `var(--SystemColorHighlightTextColor,HighlightText)` |
| `--ToggleButtonCheckedPointerOverBackgroundThemeBrush` | `#0009` | `#fff9` | `var(--SystemColorHighlightColor,Highlight)` |
| `--ToggleButtonCheckedPointerOverBorderThemeBrush` | `#0009` | `#fff9` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--ToggleButtonCheckedPressedBackgroundThemeBrush` | `transparent` | `transparent` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--ToggleButtonCheckedPressedBorderThemeBrush` | `#000` | `#fff` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--ToggleButtonCheckedPressedForegroundThemeBrush` | `#000` | `#fff` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--ToggleButtonDisabledBorderThemeBrush` | `#0006` | `#fff6` | `var(--SystemColorGrayTextColor,GrayText)` |
| `--ToggleButtonDisabledForegroundThemeBrush` | `#0006` | `#fff6` | `var(--SystemColorGrayTextColor,GrayText)` |
| `--ToggleButtonForeground` | `var(--TextFillColorPrimaryBrush)` | `var(--TextFillColorPrimaryBrush)` | `var(--SystemControlForegroundBaseHighBrush,ButtonText)` |
| `--ToggleButtonForegroundChecked` | `var(--TextOnAccentFillColorPrimaryBrush)` | `var(--TextOnAccentFillColorPrimaryBrush)` | `var(--SystemControlHighlightAltChromeWhiteBrush,HighlightText)` |
| `--ToggleButtonForegroundCheckedDisabled` | `var(--TextOnAccentFillColorDisabled,var(--TextOnAccentFillColorDisabledBrush))` | `var(--TextOnAccentFillColorDisabled,var(--TextOnAccentFillColorDisabledBrush))` | `var(--SystemControlDisabledBaseMediumLowBrush,GrayText)` |
| `--ToggleButtonForegroundCheckedPointerOver` | `var(--TextOnAccentFillColorPrimaryBrush)` | `var(--TextOnAccentFillColorPrimaryBrush)` | `var(--SystemColorButtonFaceColorBrush,ButtonFace)` |
| `--ToggleButtonForegroundCheckedPressed` | `var(--TextOnAccentFillColorSecondaryBrush)` | `var(--TextOnAccentFillColorSecondaryBrush)` | `var(--SystemColorHighlightColorBrush,Highlight)` |
| `--ToggleButtonForegroundDisabled` | `var(--TextFillColorDisabledBrush)` | `var(--TextFillColorDisabledBrush)` | `var(--SystemControlDisabledBaseMediumLowBrush,GrayText)` |
| `--ToggleButtonForegroundIndeterminate` | `var(--TextFillColorPrimaryBrush)` | `var(--TextFillColorPrimaryBrush)` | `var(--SystemControlForegroundBaseHighBrush,ButtonText)` |
| `--ToggleButtonForegroundIndeterminateDisabled` | `var(--TextFillColorDisabledBrush)` | `var(--TextFillColorDisabledBrush)` | `var(--SystemControlDisabledBaseMediumLowBrush,GrayText)` |
| `--ToggleButtonForegroundIndeterminatePointerOver` | `var(--TextFillColorPrimaryBrush)` | `var(--TextFillColorPrimaryBrush)` | `var(--SystemControlHighlightBaseHighBrush,HighlightText)` |
| `--ToggleButtonForegroundIndeterminatePressed` | `var(--TextFillColorSecondaryBrush)` | `var(--TextFillColorSecondaryBrush)` | `var(--SystemControlHighlightBaseHighBrush,HighlightText)` |
| `--ToggleButtonForegroundPointerOver` | `var(--TextFillColorPrimaryBrush)` | `var(--TextFillColorPrimaryBrush)` | `var(--SystemControlHighlightBaseHighBrush,HighlightText)` |
| `--ToggleButtonForegroundPressed` | `var(--TextFillColorSecondaryBrush)` | `var(--TextFillColorSecondaryBrush)` | `var(--SystemControlHighlightBaseHighBrush,HighlightText)` |
| `--ToggleButtonForegroundThemeBrush` | `#000` | `#fff` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--ToggleButtonPointerOverBackgroundThemeBrush` | `#00000021` | `#ffffff21` | `var(--SystemColorButtonFaceColor,ButtonFace)` |
| `--ToggleButtonPressedBackgroundThemeBrush` | `#000` | `#fff` | `var(--SystemColorButtonTextColor,ButtonText)` |
| `--ToggleButtonPressedForegroundThemeBrush` | `#fff` | `#000` | `var(--SystemColorButtonFaceColor,ButtonFace)` |

## 三、组件内部变量

这些挂在具体组件选择器上，改它们只影响那一个组件。

| 选择器 | 变量 |
| --- | --- |
| `.date-time-picker-presenter[data-v-9b200b7f].picker-accept,.date-time-picker-presenter[data-v-9b200b7f].picker-dismiss` | --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonBorderBrush, --ButtonBorderBrushPointerOver, --ButtonBorderBrushPressed |
| `.list-selection-check` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke, --CheckBoxCheckGlyphForeground |
| `.list-selection-check.is-checked` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke, --CheckBoxCheckGlyphForeground |
| `.picker-col-root[data-v-d0c7d302].picker-arrow.win-btn` | --ButtonBackground, --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled, --ButtonBorderBrush, --ButtonBorderBrushPointerOver, --ButtonBorderBrushPressed, --ButtonBorderBrushDisabled |
| `.win-appbar-button` | --appbar-background, --appbar-foreground, --appbar-border, --appbar-accelerator-foreground, --appbar-chevron-foreground |
| `.win-appbar-button.pointer-over` | --appbar-background, --appbar-foreground, --appbar-border, --appbar-accelerator-foreground, --appbar-chevron-foreground |
| `.win-appbar-button.pressed` | --appbar-background, --appbar-foreground, --appbar-border, --appbar-accelerator-foreground, --appbar-chevron-foreground |
| `.win-appbar-button.submenu-opened` | --appbar-background, --appbar-foreground, --appbar-border |
| `.win-appbar-button.win-appbar-toggle-button` | --AppBarButtonBorderThickness, --appbar-background, --appbar-foreground, --appbar-border |
| `.win-appbar-button.win-appbar-toggle-button.appbar-toggle-button-checked` | --appbar-background, --appbar-foreground, --appbar-border |
| `.win-appbar-button.win-appbar-toggle-button.appbar-toggle-button-checked.pointer-over` | --appbar-background, --appbar-foreground, --appbar-border |
| `.win-appbar-button.win-appbar-toggle-button.appbar-toggle-button-checked.pressed` | --appbar-background, --appbar-foreground, --appbar-border |
| `.win-appbar-button.win-appbar-toggle-button.appbar-toggle-button-checked:disabled` | --appbar-background, --appbar-foreground, --appbar-border |
| `.win-appbar-button.win-appbar-toggle-button.is-overflow` | --appbar-foreground, --appbar-background, --appbar-border |
| `.win-appbar-button.win-appbar-toggle-button.is-overflow:disabled` | --appbar-background, --appbar-foreground |
| `.win-appbar-button.win-appbar-toggle-button.pointer-over` | --appbar-background, --appbar-foreground, --appbar-border |
| `.win-appbar-button.win-appbar-toggle-button.pressed` | --appbar-background, --appbar-foreground, --appbar-border |
| `.win-appbar-button.win-appbar-toggle-button:disabled` | --appbar-background, --appbar-foreground, --appbar-border |
| `.win-appbar-button:disabled` | --appbar-background, --appbar-foreground, --appbar-border, --appbar-accelerator-foreground, --appbar-chevron-foreground |
| `.win-breadcrumb-layout-root[data-v-29720b03].win-breadcrumb-item-button` | --ButtonBorderThemeThickness, --ButtonBackground, --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForeground, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled, --ButtonBorderBrush, --ButtonBorderBrushPointerOver, --ButtonBorderBrushPressed, --ButtonBorderBrushDisabled |
| `.win-btn` | --ButtonPadding, --ButtonBorderThemeThickness, --ButtonCornerRadius, --ButtonBorderBrushTop, --ButtonBorderBrushBottom, --ButtonBorderBrushPointerOverTop, --ButtonBorderBrushPointerOverBottom, --ButtonBorderBrushPressedTop, --ButtonBorderBrushPressedBottom, --ButtonBorderBrushDisabledTop, --ButtonBorderBrushDisabledBottom, --ButtonBackgroundCurrent, --ButtonForegroundCurrent, --ButtonBorderBrushCurrent, --ButtonBorderBrushTopCurrent, --ButtonBorderBrushBottomCurrent |
| `.win-btn.AccentButtonStyle` | --ButtonBackground, --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForeground, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled, --ButtonBorderBrush, --ButtonBorderBrushTop, --ButtonBorderBrushBottom, --ButtonBorderBrushPointerOver, --ButtonBorderBrushPointerOverTop, --ButtonBorderBrushPointerOverBottom, --ButtonBorderBrushPressed, --ButtonBorderBrushPressedTop, --ButtonBorderBrushPressedBottom, --ButtonBorderBrushDisabled, --ButtonBorderBrushDisabledTop, --ButtonBorderBrushDisabledBottom, --AccentButtonBorderBrushBottom, --AccentButtonBorderBrushPointerOverBottom |
| `.win-btn.SubtleButtonStyle` | --ButtonBackground, --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForeground, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled, --ButtonBorderBrush, --ButtonBorderBrushTop, --ButtonBorderBrushBottom, --ButtonBorderBrushPointerOver, --ButtonBorderBrushPointerOverTop, --ButtonBorderBrushPointerOverBottom, --ButtonBorderBrushPressed, --ButtonBorderBrushPressedTop, --ButtonBorderBrushPressedBottom, --ButtonBorderBrushDisabled, --ButtonBorderBrushDisabledTop, --ButtonBorderBrushDisabledBottom |
| `.win-btn:active,.win-btn.is-pressed` | --ButtonBackgroundCurrent, --ButtonForegroundCurrent, --ButtonBorderBrushCurrent, --ButtonBorderBrushTopCurrent, --ButtonBorderBrushBottomCurrent |
| `.win-btn:disabled` | --ButtonBackgroundCurrent, --ButtonForegroundCurrent, --ButtonBorderBrushCurrent, --ButtonBorderBrushTopCurrent, --ButtonBorderBrushBottomCurrent |
| `.win-btn:hover` | --ButtonBackgroundCurrent, --ButtonForegroundCurrent, --ButtonBorderBrushCurrent, --ButtonBorderBrushTopCurrent, --ButtonBorderBrushBottomCurrent |
| `.win-checkbox.grid-checkbox` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke, --CheckBoxCheckGlyphForeground |
| `.win-checkbox.grid-checkbox.is-checked,.win-checkbox.grid-checkbox.is-indeterminate` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke, --CheckBoxCheckGlyphForeground |
| `.win-checkbox.grid-checkbox.is-checked:active,.win-checkbox.grid-checkbox.is-indeterminate:active` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke, --CheckBoxCheckGlyphForeground |
| `.win-checkbox.grid-checkbox.is-checked:hover,.win-checkbox.grid-checkbox.is-indeterminate:hover` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke |
| `.win-checkbox.grid-checkbox.is-unchecked` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke, --CheckBoxCheckGlyphForeground |
| `.win-checkbox.grid-checkbox.is-unchecked:active` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke |
| `.win-checkbox.grid-checkbox.is-unchecked:hover` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke |
| `.win-checkbox.is-checked,.win-checkbox.is-indeterminate` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke, --CheckBoxCheckGlyphForeground |
| `.win-checkbox.is-checked:active,.win-checkbox.is-indeterminate:active` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke, --CheckBoxCheckGlyphForeground |
| `.win-checkbox.is-checked:hover,.win-checkbox.is-indeterminate:hover` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke |
| `.win-checkbox.is-unchecked` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke |
| `.win-checkbox.is-unchecked:active` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke |
| `.win-checkbox.is-unchecked:hover` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke |
| `.win-color-picker` | --cp-spectrum-size, --cp-preview-width, --cp-preview-gap, --cp-total-width |
| `.win-combo-box,.win-combo-flyout` | --ComboBoxBackground, --ComboBoxBackgroundPointerOver, --ComboBoxBackgroundPressed, --ComboBoxBackgroundDisabled, --ComboBoxBackgroundFocused, --ComboBoxBackgroundBorderBrushFocused, --ComboBoxForeground, --ComboBoxForegroundPointerOver, --ComboBoxForegroundPressed, --ComboBoxForegroundDisabled, --ComboBoxForegroundFocused, --ComboBoxHeaderForeground, --ComboBoxHeaderForegroundDisabled, --ComboBoxPlaceHolderForeground, --ComboBoxPlaceHolderForegroundPointerOver, --ComboBoxPlaceHolderForegroundPressed, --ComboBoxPlaceHolderForegroundDisabled, --ComboBoxPlaceHolderForegroundFocused, --ComboBoxBorderBrush, --ComboBoxBorderBrushPointerOver, --ComboBoxBorderBrushPressed, --ComboBoxBorderBrushDisabled, --ComboBoxDropDownGlyphForeground, --ComboBoxDropDownGlyphForegroundDisabled, --ComboBoxDropDownGlyphForegroundFocused, --ComboBoxDropDownForeground, --ComboBoxDropDownBorderBrush, --ComboBoxDropDownBackgroundPointerOver, --ComboBoxDropDownBackgroundPointerPressed, --ComboBoxFocusedDropDownBackgroundPointerPressed, --ComboBoxItemForeground, --ComboBoxItemForegroundPointerOver, --ComboBoxItemForegroundPressed, --ComboBoxItemForegroundDisabled, --ComboBoxItemForegroundSelected, --ComboBoxItemForegroundSelectedPointerOver, --ComboBoxItemForegroundSelectedPressed, --ComboBoxItemForegroundSelectedDisabled, --ComboBoxItemBackground, --ComboBoxItemBackgroundPointerOver, --ComboBoxItemBackgroundPressed, --ComboBoxItemBackgroundDisabled, --ComboBoxItemBackgroundSelected, --ComboBoxItemBackgroundSelectedUnfocused, --ComboBoxItemBackgroundSelectedPointerOver, --ComboBoxItemBackgroundSelectedPressed, --ComboBoxItemBackgroundSelectedDisabled, --ComboBoxItemPillFillBrush, --ComboBoxThemeMinWidth, --ComboBoxBorderThemeThickness, --ComboBoxTopHeaderMargin, --ComboBoxItemThemePadding, --ComboBoxCornerRadius |
| `.win-combo-btn` | --ComboBoxBorderCurrent, --ComboBoxBackgroundCurrent, --ComboBoxPlaceholderCurrent |
| `.win-combo-btn:active` | --ComboBoxBorderCurrent, --ComboBoxPlaceholderCurrent, --ComboBoxBackgroundCurrent |
| `.win-combo-btn:disabled` | --ComboBoxBorderCurrent, --ComboBoxPlaceholderCurrent, --ComboBoxBackgroundCurrent |
| `.win-combo-btn:hover` | --ComboBoxBorderCurrent, --ComboBoxPlaceholderCurrent, --ComboBoxBackgroundCurrent |
| `.win-commandbar-flyout` | --AppBarButtonBackground, --AppBarButtonBackgroundPointerOver, --AppBarButtonBackgroundPressed, --AppBarButtonForeground, --AppBarButtonForegroundPointerOver, --AppBarButtonForegroundPressed, --AppBarButtonForegroundDisabled, --AppBarButtonBorderBrush, --AppBarButtonBorderBrushPointerOver, --AppBarButtonBorderBrushPressed, --AppBarButtonBorderBrushDisabled, --AppBarButtonBorderThickness, --AppBarToggleButtonBorderBrushChecked, --AppBarToggleButtonBorderBrushCheckedPointerOver, --AppBarToggleButtonBorderBrushCheckedPressed, --AppBarToggleButtonBorderBrushCheckedDisabled |
| `.win-date-picker.win-date-picker[data-v-be5c0f82]` | --DatePickerButtonBorderBrush, --DatePickerButtonBorderBrushPointerOver |
| `.win-date-picker[data-v-be5c0f82].picker-button` | --ButtonBackground, --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForeground, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled, --ButtonBorderBrush, --ButtonBorderBrushPointerOver, --ButtonBorderBrushPressed, --ButtonBorderBrushDisabled |
| `.win-hyperlink-button.disabled` | --HyperlinkButtonCurrentForeground, --HyperlinkButtonCurrentBackground, --HyperlinkButtonCurrentBorderBrush |
| `.win-hyperlink-button.is-pressed:not(.disabled),.win-hyperlink-button:active:not(.disabled)` | --HyperlinkButtonCurrentForeground, --HyperlinkButtonCurrentBackground, --HyperlinkButtonCurrentBorderBrush |
| `.win-hyperlink-button:hover:not(.disabled)` | --HyperlinkButtonCurrentForeground, --HyperlinkButtonCurrentBackground, --HyperlinkButtonCurrentBorderBrush |
| `.win-infobar[data-v-2cc5903a].uses-default-close-button-style` | --ButtonBackground, --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForeground, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled, --ButtonBorderBrush, --ButtonBorderBrushTop, --ButtonBorderBrushBottom, --ButtonBorderBrushPointerOver, --ButtonBorderBrushPressed, --ButtonBorderBrushDisabled |
| `.win-item-container.win-item-container-checkbox[data-v-4fdf6a17]` | --CheckBoxCheckBackgroundFill, --CheckBoxCheckBackgroundStroke, --CheckBoxCheckGlyphForeground |
| `.win-number-box[data-v-5508e365]` | --RepeatButtonBackground, --RepeatButtonBackgroundPointerOver, --RepeatButtonBackgroundPressed, --RepeatButtonBackgroundDisabled, --RepeatButtonForeground, --RepeatButtonForegroundPointerOver, --RepeatButtonForegroundPressed, --RepeatButtonForegroundDisabled, --RepeatButtonBorderBrush, --RepeatButtonBorderBrushPointerOver, --RepeatButtonBorderBrushPressed, --RepeatButtonBorderBrushDisabled |
| `.win-number-compact-popup[data-v-5508e365]` | --RepeatButtonBackground, --RepeatButtonBackgroundPointerOver, --RepeatButtonBackgroundPressed, --RepeatButtonBackgroundDisabled, --RepeatButtonForeground, --RepeatButtonForegroundPointerOver, --RepeatButtonForegroundPressed, --RepeatButtonForegroundDisabled, --RepeatButtonBorderBrush, --RepeatButtonBorderBrushPointerOver, --RepeatButtonBorderBrushPressed, --RepeatButtonBorderBrushDisabled |
| `.win-pips-pager[data-v-8817e27d].navigation-button,.win-pips-pager[data-v-8817e27d].pip-button` | --ButtonBackground, --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled, --ButtonBorderBrushPointerOver, --ButtonBorderBrushPointerOverTop, --ButtonBorderBrushPressed, --ButtonBorderBrushPressedTop, --ButtonBorderBrushDisabled, --ButtonBorderBrushDisabledTop, --ButtonBorderBrushPointerOverBottom, --ButtonBorderBrushPressedBottom, --ButtonBorderBrushDisabledBottom |
| `.win-pips-pager[data-v-8817e27d].pip-button` | --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled |
| `.win-progress-bar[data-v-0fde795c]` | --progress-bar-foreground, --progress-bar-background, --progress-bar-corner-radius |
| `.win-rating-control` | --rating-font-size, --rating-actual-size, --rating-item-spacing, --rating-unselected-foreground, --rating-selected-foreground, --rating-placeholder-foreground, --rating-pointer-placeholder-foreground, --rating-disabled-selected-foreground |
| `.win-repeat-button` | --ButtonBackground, --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForeground, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled, --ButtonBorderBrush, --ButtonBorderBrushPointerOver, --ButtonBorderBrushPressed, --ButtonBorderBrushDisabled |
| `.win-slider-root` | --ControlSolidFillColorDefaultBrush, --ControlFillColorInputActiveBrush, --SliderTrackFill, --SliderTrackFillPointerOver, --SliderTrackFillPressed, --SliderTrackFillDisabled, --SliderTrackValueFill, --SliderTrackValueFillPointerOver, --SliderTrackValueFillPressed, --SliderTrackValueFillDisabled, --SliderThumbBackground, --SliderThumbBackgroundPointerOver, --SliderThumbBackgroundPressed, --SliderThumbBackgroundDisabled, --SliderOuterThumbBackground, --SliderThumbBorderBrush, --SliderTickBarFill, --SliderTickBarFillDisabled, --SliderInlineTickBarFill, --SliderHeaderForeground, --SliderHeaderForegroundDisabled, --SliderThumbCornerRadius, --SliderTrackCornerRadius, --SliderInnerThumbWidth, --SliderInnerThumbHeight |
| `.win-split-root-grid.win-btn` | --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled |
| `.win-textbox[data-v-039bd1f6]` | --textbox-content-min-height, --textbox-background, --textbox-background-pointer-over, --textbox-background-pressed, --textbox-background-focused, --textbox-background-disabled, --textbox-border-top, --textbox-border-bottom, --textbox-border-focused, --textbox-foreground, --textbox-foreground-pointer-over, --textbox-foreground-focused, --textbox-foreground-disabled, --textbox-placeholder-foreground, --textbox-placeholder-foreground-pointer-over, --textbox-placeholder-foreground-focused, --textbox-placeholder-foreground-disabled, --textbox-button-background-pointer-over, --textbox-button-background-pressed, --textbox-button-foreground, --textbox-button-foreground-pointer-over, --textbox-button-foreground-pressed |
| `.win-time-picker.win-time-picker[data-v-54e9019b]` | --TimePickerButtonBorderBrush, --TimePickerButtonBorderBrushPointerOver |
| `.win-time-picker[data-v-54e9019b].picker-button` | --ButtonBackground, --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForeground, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled, --ButtonBorderBrush, --ButtonBorderBrushPointerOver, --ButtonBorderBrushPressed, --ButtonBorderBrushDisabled |
| `.win-titlebar.is-deactivated.win-titlebar-back-button[data-v-26cf9148]:not(:disabled),.win-titlebar.is-deactivated.win-titlebar-pane-toggle-button[data-v-26cf9148]` | --TitleBarBackButtonForeground, --TitleBarPaneToggleButtonForeground |
| `.win-titlebar[data-v-26cf9148]` | --TitleBarCompactHeight, --TitleBarExpandedHeight, --TitleBarBackButtonWidth, --TitleBarPaneToggleButtonWidth, --TitleBarLeftPaddingWidth, --TitleBarRightPaddingWidth, --TitleBarLeftHeaderPaddingWidth, --TitleBarHeaderNegativeInsetPaddingWidth, --TitleBarMinDragRegionWidth, --TitleBarDeactivatedOpacity, --TitleBarCompactContentMargin, --TitleBarIconMaxWidth, --TitleBarIconMaxHeight, --TitleBarIconMargin, --TitleBarTitleMargin, --TitleBarSubtitleMargin, --TitleBarForegroundBrush, --TitleBarDeactivatedForegroundBrush, --TitleBarSubtitleForegroundBrush, --TitleBarSubtitleDeactivatedForegroundBrush, --TitleBarBackButtonBackground, --TitleBarBackButtonBackgroundPointerOver, --TitleBarBackButtonBackgroundPressed, --TitleBarBackButtonForegroundDisabled, --TitleBarPaneToggleButtonBackground, --TitleBarPaneToggleButtonBackgroundPointerOver, --TitleBarPaneToggleButtonBackgroundPressed |
| `.win-toggle-button` | --ButtonBackground, --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForeground, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled, --ButtonBorderBrush, --ButtonBorderBrushPointerOver, --ButtonBorderBrushPressed, --ButtonBorderBrushDisabled |
| `.win-toggle-button.is-checked` | --ButtonBackground, --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForeground, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled, --ButtonBorderBrush, --ButtonBorderBrushPointerOver, --ButtonBorderBrushTop, --ButtonBorderBrushBottom, --ButtonBorderBrushPressed, --ButtonBorderBrushDisabled |
| `.win-toggle-button.is-indeterminate` | --ButtonBackground, --ButtonBackgroundPointerOver, --ButtonBackgroundPressed, --ButtonBackgroundDisabled, --ButtonForeground, --ButtonForegroundPointerOver, --ButtonForegroundPressed, --ButtonForegroundDisabled, --ButtonBorderBrush, --ButtonBorderBrushPointerOver, --ButtonBorderBrushPressed, --ButtonBorderBrushDisabled |
| `:is(.win-media-player-element,.flyout-presenter:has(.win-media-volume-panel),.flyout-presenter:has(.win-media-rate-panel))` | --MediaTransportControlsPanelBackground, --MediaTransportControlsFlyoutBackground, --MediaTransportControlsBorderBrush, --MediaTransportControlsFillMediaText, --MediaTransportControlsFillTimeElapsedText, --MTCHorizontalVolumeSliderWidth |
| `html.basic-input-example-theme:has(.example-display[data-theme=light]).example-container` | --card-bg, --CardBackgroundFillColorDefaultBrush |

