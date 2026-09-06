import { getQuickJS } from "quickjs-emscripten";

let quickJSInstance = null;

getQuickJS().then(instance => {
  quickJSInstance = instance;
});

async function vmJsRun(code) {
  try {
    const QuickJS = await getQuickJS();
    const vm = QuickJS.newContext();
    let value = '';
    const result = vm.evalCode(code);

    if (result.error) {
      value = vm.dump(result.error);
      result.error.dispose();
    }
    else {
      value = vm.dump(result.value);
      result.value.dispose();
    }
    return value;
  } catch (e) {
    throw new Error(e.message);
  }
}

export const OriginalPlugin = {
  'JS実行': {
    type: 'func',
    josi: [['を', 'の']],
    async: true,
    fn: async function (code) {
      if (!quickJSInstance) {
        throw new Error("QuickJSの初期化中です。少し待ってから実行してください。");
      }
      
      const vm = quickJSInstance.newContext();
      try {
        const result = vm.evalCode(code);
        if (result.error) {
          const err = vm.dump(result.error);
          result.error.dispose();
          throw new Error(err.message || String(err));
        }
        const val = vm.dump(result.value);
        result.value.dispose();
        return val;
      } finally {
        vm.dispose();
      }
    }
  },
  'JS関数実行': {
    type: 'func',
    josi: [['を', 'の']],
    async: true,
    fn: async function (code) {
      return await vmJsRun(code);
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
