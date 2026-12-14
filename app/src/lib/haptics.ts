import * as Haptics from 'expo-haptics';

export function light() {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

export function success() {
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}
