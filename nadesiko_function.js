export const OriginalPlugin = {
  'meta': {
    type: 'plugin',
    stream: 'nadesiko3',
    version: '3.6.0',
    author: 'manimania',
    native: false
  },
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
