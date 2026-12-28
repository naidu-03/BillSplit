import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const ok = Platform.OS === 'ios' || Platform.OS === 'android';

export const tapLight  = () => ok && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
export const tapMedium = () => ok && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
export const tapHeavy  = () => ok && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
export const success   = () => ok && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
export const warning   = () => ok && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
export const error     = () => ok && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
export const select    = () => ok && Haptics.selectionAsync();
