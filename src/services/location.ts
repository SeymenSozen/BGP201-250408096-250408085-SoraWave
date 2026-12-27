import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { Coords } from '../utils/geo';

const native = NativeModules.SoraLocation as
  | { getCurrent(): Promise<Coords> }
  | undefined;

const PERMISSION = PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION;

export const locationSupported = Platform.OS === 'android' && !!native;

export function hasLocationPermission(): Promise<boolean> {
  return PermissionsAndroid.check(PERMISSION);
}

export async function askLocationPermission(): Promise<
  'granted' | 'denied' | 'blocked'
> {
  const result = await PermissionsAndroid.request(PERMISSION);
  if (result === PermissionsAndroid.RESULTS.GRANTED) {
    return 'granted';
  }
  return result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
    ? 'blocked'
    : 'denied';
}

export function getCurrentCoords(): Promise<Coords> {
  if (!native) {
    return Promise.reject(new Error('Konum bu cihazda desteklenmiyor.'));
  }
  return native.getCurrent();
}
