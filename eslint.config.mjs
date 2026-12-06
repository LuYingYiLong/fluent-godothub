import { defineConfig } from 'eslint/config'
import tseslint from '@electron-toolkit/eslint-config-ts'
import eslintConfigPrettier from '@electron-toolkit/eslint-config-prettier'
import eslintPluginVue from 'eslint-plugin-vue'
import vueParser from 'vue-eslint-parser'

export default defineConfig(
  { ignores: ['**/node_modules', '**/dist', '**/out'] },
  tseslint.configs.recommended,
  eslintPluginVue.configs['flat/recommended'],
  {
    rules: {
      'vue/attribute-hyphenation': [
        'error',
        'always',
        {
          ignoreTags: [
            'StackPanel',
            'TextBlock',
            'TitleBar',
            'AutoSuggestBox',
            'PersonPicture',
            'GridView',
            'Button',
            'SelectorBar',
            'SelectorBarItem',
            'NavigationView',
            'NavigationViewItem',
            'FlipView',
            'Image',
            'Border',
            'SymbolIcon',
            'Run',
            'ItemsWrapGrid',
            'Bold',
            'FontIcon',
            'ScrollViewer',
            'Rating',
            'InfoBar',
            'ImageIconSource',
            'TextBox',
            'MenuFlyout',
            'MenuFlyoutItem',
            'ContentDialog',
            'Flyout',
            'Expander',
            'RadioButtons',
            'RadioButton',
            'ComboBox'
          ]
        }
      ]
    }
  },
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        ecmaFeatures: {
          jsx: true
        },
        extraFileExtensions: ['.vue'],
        parser: tseslint.parser
      }
    }
  },
  {
    files: ['**/*.{ts,mts,tsx,vue}'],
    rules: {
      'vue/require-default-prop': 'off',
      'vue/multi-word-component-names': 'off',
      'vue/block-lang': [
        'error',
        {
          script: {
            lang: 'ts'
          }
        }
      ]
    }
  },
  eslintConfigPrettier
)
