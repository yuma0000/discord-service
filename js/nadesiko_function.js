import { getQuickJS } from "quickjs-emscripten";

let quickJSInstance = null;

getQuickJS().then(instance => {
  quickJSInstance = instance;
});

function vmJsRun(code) {
  try {
    if (!quickJSInstance) {
      throw new Error("QuickJSの初期化中です。");
    }

    const vm = quickJSInstance.newContext();
    const result = vm.evalCode(code);
    if (result.error) {
      const err = vm.dump(result.error);
      result.error.dispose();
      throw new Error(err.message || String(err));
    }
    else {
      const val = vm.dump(result.value);
      result.value.dispose();
      return val;
    }
  } catch (e) {
    throw new Error(e.message);
  }
}

export const OriginalPlugin = {
  'JS実行': {
    type: 'func',
    josi: [['を', 'の']],
    fn: function (code) {      
      return vmJsRun(code);
    }
  },
  'JS関数実行': {
    type: 'func',
    josi: [['を', 'の']],
    fn: function (code) {
      return vmJsRun(code);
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
  'シズ': {
    type: 'func',
    josi: [['を', 'の']],
    fn: function (code) {
      throw new Error('シズはお使いの環境では対応しておりません。');
    }
  },
  'もももも': {
    type: 'func',
    josi: [['を', 'の']],
    fn: function (code) {
      throw new Error('ももももはお使いの環境では対応しておりません。');
    }
  }
};
