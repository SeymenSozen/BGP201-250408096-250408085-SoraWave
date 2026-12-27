import { useCallback, useEffect, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { describeError } from '../services/errors';
import {
  askLocationPermission,
  getCurrentCoords,
  hasLocationPermission,
  locationSupported,
} from '../services/location';
import { Coords } from '../utils/geo';

/** Yaklaşık konum. İzin önceden verildiyse açılışta sormadan okunur. */
export function useNearby() {
  const [coords, setCoords] = useState<Coords | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (locationSupported && (await hasLocationPermission())) {
        const here = await getCurrentCoords();
        if (active) {
          setCoords(here);
        }
      }
    })().catch(e => console.warn('Konum okunamadı:', e.message));
    return () => {
      active = false;
    };
  }, []);

  const enable = useCallback(async () => {
    setLoading(true);
    try {
      const answer = await askLocationPermission();
      if (answer === 'granted') {
        setCoords(await getCurrentCoords());
      } else if (answer === 'blocked') {
        Alert.alert(
          'Konum izni kapalı',
          'Yakınındaki konserleri görmek için ayarlardan konum iznini açabilirsin.',
          [
            { text: 'Vazgeç', style: 'cancel' },
            { text: 'Ayarları aç', onPress: () => Linking.openSettings() },
          ],
        );
      }
    } catch (e) {
      Alert.alert('Konum alınamadı', describeError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  return { supported: locationSupported, coords, loading, enable };
}
