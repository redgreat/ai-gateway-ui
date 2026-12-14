import antfu from '@antfu/eslint-config'

export default antfu(
  {
    vue: true,
    typescript: true,
    // 仓内格式现实：双引号、分号 —— 关闭 antfu 相反默认，避免无意义全量改写
    stylistic: {
      quotes: 'single',
      semi: true,
    },
    ignores: ['dist/', 'node_modules/', 'src/api/schema.d.ts', 'docs/', '*.md'],
  },
  {
    rules: {
      // 与现有代码风格对齐的放宽项
      'style/brace-style': 'off',
      'style/member-delimiter-style': 'off',
      'style/operator-linebreak': 'off',
      'style/arrow-parens': 'off',
      'style/quote-props': 'off',
      'antfu/if-newline': 'off',
      'style/indent': 'off',
      'vue/max-attributes-per-line': 'off',
      'vue/first-attribute-linebreak': 'off',
      'vue/html-closing-bracket-newline': 'off',
      'vue/html-indent': 'off',
      'vue/html-self-closing': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/attributes-order': 'off',
      'vue/require-prop-types': 'off',
      'ts/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-console': 'off',
      'unused-imports/no-unused-vars': 'off',
      'node/prefer-global/process': 'off',
      'perfectionist/sort-imports': 'off',
    },
  },
)
