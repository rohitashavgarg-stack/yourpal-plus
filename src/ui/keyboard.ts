import { Keyboard, TextInput, findNodeHandle, type GestureResponderEvent } from 'react-native';

// Put on a page's root View as onStartShouldSetResponderCapture: a touch anywhere except the field being typed in puts the keyboard away,
// and the touch still goes on to what was tapped (a button still presses).
export function dismissKeyboardOnOutsideTouch(e: GestureResponderEvent): boolean {
  const focused = TextInput.State.currentlyFocusedInput?.();
  if (focused && e.nativeEvent.target !== findNodeHandle(focused as never)) Keyboard.dismiss();
  return false;
}
