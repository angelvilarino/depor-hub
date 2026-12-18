jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-reanimated', () => {
  const Native = require('react-native');
  const builder = () => {
    const animation = {};
    for (const method of [
      'duration',
      'delay',
      'reduceMotion',
      'withCallback',
      'springify',
      'damping',
    ]) {
      animation[method] = () => animation;
    }
    return animation;
  };
  return {
    __esModule: true,
    default: {
      View: Native.View,
      Text: Native.Text,
      ScrollView: Native.ScrollView,
      createAnimatedComponent: (component) => component,
    },
    runOnJS: (callback) => callback,
    runOnUI: (callback) => callback,
    useAnimatedStyle: (factory) => factory(),
    useSharedValue: (value) => ({ value }),
    withSpring: (value) => value,
    withTiming: (value) => value,
    FadeIn: builder(),
    FadeInDown: builder(),
    FadeInUp: builder(),
    ReduceMotion: { System: 'system', Never: 'never', Always: 'always' },
  };
});
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const { View } = require('react-native');
  const gesture = {};
  for (const method of [
    'minDistance',
    'minPointers',
    'maxPointers',
    'numberOfTaps',
    'onBegin',
    'onStart',
    'onUpdate',
    'onEnd',
    'onFinalize',
    'onChange',
    'enabled',
    'runOnJS',
    'simultaneousWith',
  ]) {
    gesture[method] = () => gesture;
  }
  return {
    Gesture: {
      Pan: () => gesture,
      Pinch: () => gesture,
      Tap: () => gesture,
      Exclusive: () => gesture,
      Simultaneous: () => gesture,
      Race: () => gesture,
    },
    GestureDetector: ({ children }) => React.createElement(View, null, children),
    GestureHandlerRootView: View,
  };
});

// Los iconos cargan fuentes nativas que no existen en el entorno de Jest.
jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  const Icon = ({ name }) => React.createElement(Text, null, name);
  return { Ionicons: Icon };
});

// WebView nativo: el reproductor se prueba simulando sus mensajes.
jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  const WebView = React.forwardRef((props, ref) => {
    React.useImperativeHandle(ref, () => ({
      injectJavaScript: (script) => {
        globalThis.__injectedScripts = [...(globalThis.__injectedScripts ?? []), script];
      },
    }));
    return React.createElement(View, props);
  });
  WebView.displayName = 'WebView';
  return { __esModule: true, WebView, default: WebView };
});
