import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { monthGrid, MONTHS } from '../utils/date';
import { socialStyles as x } from './socialStyles';

const WEEKDAYS = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];

/** Geçmiş günleri kapalı, tek ay gösteren takvim. */
export default function DatePicker({
  value,
  onChange,
}: {
  value: Date | null;
  onChange: (day: Date) => void;
}) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [view, setView] = useState(() => {
    const start = value ?? today;
    return new Date(start.getFullYear(), start.getMonth(), 1);
  });
  const year = view.getFullYear();
  const month = view.getMonth();
  const atStart =
    year === today.getFullYear() && month === today.getMonth();

  return (
    <View style={x.calendar}>
      <View style={x.calendarHead}>
        <TouchableOpacity
          style={[x.calendarNav, atStart && x.disabled]}
          disabled={atStart}
          accessibilityLabel="Önceki ay"
          onPress={() => setView(new Date(year, month - 1, 1))}>
          <Text style={x.calendarNavText}>‹</Text>
        </TouchableOpacity>
        <Text style={x.calendarTitle}>
          {MONTHS[month]} {year}
        </Text>
        <TouchableOpacity
          style={x.calendarNav}
          accessibilityLabel="Sonraki ay"
          onPress={() => setView(new Date(year, month + 1, 1))}>
          <Text style={x.calendarNavText}>›</Text>
        </TouchableOpacity>
      </View>
      <View style={x.calendarGrid}>
        {WEEKDAYS.map(d => (
          <View key={d} style={x.calendarCell}>
            <Text style={x.calendarWeekday}>{d}</Text>
          </View>
        ))}
        {monthGrid(year, month).map((day, i) => {
          if (day === null) {
            return <View key={`bos${i}`} style={x.calendarCell} />;
          }
          const date = new Date(year, month, day);
          const past = date < today;
          const active = value?.getTime() === date.getTime();
          return (
            <TouchableOpacity
              key={day}
              disabled={past}
              accessibilityLabel={`${day} ${MONTHS[month]} ${year}`}
              accessibilityState={{ selected: active, disabled: past }}
              style={[
                x.calendarCell,
                active && x.calendarCellActive,
                past && x.disabled,
              ]}
              onPress={() => onChange(date)}>
              <Text style={[x.calendarDay, active && x.calendarDayActive]}>
                {day}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
