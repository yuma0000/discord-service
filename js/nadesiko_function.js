import { getQuickJS } from "quickjs-emscripten";

const QuickJS = await getQuickJS();
const vm = QuickJS.newContext();

async function vmJsRun(code) {
  try {
    const value = '';
    const result = vm.evalCode(code);
    if (result.error) {
      value = vm.dump(result.error);
      result.error.dispose();
    }
    else {
      value = vm.dump(result.value);
      result.value.dispose();
    }
    result value;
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
