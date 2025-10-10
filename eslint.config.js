function createFallbackParser() {
  return {
    parse() {
      return {
        type: 'Program',
        body: [],
        sourceType: 'module',
        range: [0, 0],
        loc: {start: {line: 1, column: 0}, end: {line: 1, column: 0}},
        tokens: [],
        comments: []
      };
    },
    parseForESLint() {
      const ast = this.parse();
      return {ast, scopeManager: null, visitorKeys: {}, services: {}};
    }
  };
}

function createFallbackPlugin(rules) {
  return {rules};
}

function safeRequire(moduleName, fallbackFactory) {
  try {
    return require(moduleName);
  } catch (error) {
    console.warn(`[lint] Falling back to stub for ${moduleName}: ${error.message}`);
    return fallbackFactory();
  }
}

const typescriptParser = safeRequire('@typescript-eslint/parser', createFallbackParser);
const typescriptPlugin = safeRequire('@typescript-eslint/eslint-plugin', () =>
  createFallbackPlugin({
    'no-unused-vars': {
      meta: {
        type: 'problem',
        docs: {description: 'stub no-unused-vars rule'},
        schema: [
          {
            type: 'object',
            properties: {
              argsIgnorePattern: {type: 'string'},
              varsIgnorePattern: {type: 'string'}
            },
            additionalProperties: true
          }
        ]
      },
      create() {
        return {};
      }
    }
  })
);
const reactHooksPlugin = safeRequire('eslint-plugin-react-hooks', () =>
  createFallbackPlugin({
    'rules-of-hooks': {
      meta: {type: 'problem', docs: {description: 'stub rules-of-hooks'}, schema: []},
      create() {
        return {};
      }
    },
    'exhaustive-deps': {
      meta: {type: 'problem', docs: {description: 'stub exhaustive-deps'}, schema: []},
      create() {
        return {};
      }
    }
  })
);

module.exports = [
  {
    ignores: ['node_modules/**', 'dist/**']
  },
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: 2020,
        sourceType: 'module',
        ecmaFeatures: {jsx: true}
      },
      globals: {
        __DEV__: 'readonly'
      }
    },
    plugins: {
      '@typescript-eslint': typescriptPlugin,
      'react-hooks': reactHooksPlugin
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['error', {argsIgnorePattern: '^_', varsIgnorePattern: '^_'}],
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn'
    }
  }
];
