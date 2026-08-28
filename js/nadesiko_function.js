export const OriginalPlugin = {
  'JS実行': {
    type: 'func',
    josi: [['を', 'の']],
    fn: function (code) {
      throw new Error('JSの実行はダメですよ！');
    }
  },
  'JS関数実行': {
    type: 'func',
    josi: [['を', 'の']],
    fn: function (code) {
      throw new Error('JSの実行はダメですよ！');
    }
  },
  'JSオブジェクト取得': {
    type: 'func',
    josi: [['の']],
    fn: function (code) {
      throw new Error('JSの実行はダメですよ！');
    }
  },
  'ゆーゆー': {
    type: 'func',
    josi: [['を', 'の']],
    fn: function (code) {
      throw new Error('ゆーゆーはお使いの環境では対応しておりません。');
    }
  },
  'シズ=ニグラス': {
    type: 'func',
    josi: [['を', 'の']],
    fn: function (code) {
      throw new Error('シズ=ニグラスはお使いの環境では対応しておりません。');
    }
  }
};
