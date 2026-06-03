export default {
  extends: ['stylelint-config-standard', 'stylelint-config-recess-order'],
  plugins: ['stylelint-order'],
  rules: {
    // CSS ModulesはcamelCaseのクラス名を使うため、標準のkebab-case縛りを外す。
    'selector-class-pattern': null,

    // アプリ内でIDセレクタを使う場合も、命名規則で余計な警告を出さない。
    'selector-id-pattern': null,

    // CSS変数は kebab-case に統一する。
    'custom-property-pattern': '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$',

    // CSS Modulesの :global / :local はstylelint標準では未知扱いなので許可する。
    'selector-pseudo-class-no-unknown': [
      true,
      {
        ignorePseudoClasses: ['global', 'local'],
      },
    ],

    // コメントは説明の近くに置きたいので、直前の空行を必須にしない。
    'comment-empty-line-before': null,

    // CSS変数をまとまりの中で自然に書けるよう、直前の空行を必須にしない。
    'custom-property-empty-line-before': null,

    // CSS Modulesの composes は標準CSSプロパティではないため許可する。
    'property-no-unknown': [
      true,
      {
        ignoreProperties: ['composes'],
      },
    ],

    // iOS 15.3以前はunprefixed user-selectを認識しないため、-webkit-user-selectを許可する。
    'property-no-vendor-prefix': [
      true,
      {
        ignoreProperties: ['-webkit-user-select'],
      },
    ],
  },
};
