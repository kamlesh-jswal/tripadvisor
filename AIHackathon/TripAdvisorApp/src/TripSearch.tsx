import React, { useState } from 'react';
import {
  TextInput,
  TouchableOpacity,
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
export default function TripSearch() {
  const [destination, setDestination] = useState('');
  const [days, setDays] = useState('');
  const [pref, setPref] = useState('');
  const [itinerary, setItinerary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  function validate() {
    const newErrors = {};
    if (!destination.trim()) newErrors.destination = 'Destination is required';
    if (!days.trim()) newErrors.days = 'Number of days is required';
    else if (isNaN(days) || Number(days) < 1) {
      newErrors.days = 'Enter a valid number of days';
    } else if (Number(days) > 3) {
      newErrors.days = 'You can only generate up to 3 days itinerary';
    }
    if (!pref.trim()) newErrors.pref = 'Preference is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function generate() {
    if (!validate()) return;
    setLoading(true);
    try {
      const r = await fetch('http://localhost:3000/api/itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination,
          days: Number(days),
          preferences: pref,
        }),
      });
      const data = await r.json();
      setItinerary(data);
      console.log('data: ', data);
    } catch (e) {
      setErrors({ general: 'Something went wrong. Please try again.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, padding: 16 }}>
      {/* Heading */}
      <View style={{ marginBottom: 20 }}>
        <Text style={styles.title}>🌍 Trip Planner</Text>
        <Text style={styles.subtitle}>
          Enter your destination, days, and preference to generate a custom
          itinerary.
        </Text>
      </View>
      {/* Destination */}
      <TextInput
        placeholder="Destination (e.g., Tokyo)"
        value={destination}
        onChangeText={setDestination}
        style={styles.input}
      />
      {errors.destination && (
        <Text style={styles.error}>{errors.destination}</Text>
      )}
      {/* Days */}
      <TextInput
        placeholder="Days"
        value={days}
        onChangeText={setDays}
        keyboardType="numeric"
        style={styles.input}
      />
      {errors.days && <Text style={styles.error}>{errors.days}</Text>}
      {/* Preference */}
      <TextInput
        placeholder="Preference (food, culture, adventure)"
        value={pref}
        onChangeText={setPref}
        style={styles.input}
      />
      {errors.pref && <Text style={styles.error}>{errors.pref}</Text>}
      {/* Generate Button */}
      <TouchableOpacity
        style={styles.button}
        onPress={generate}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Generate Itinerary</Text>
        )}
      </TouchableOpacity>
      {errors.general && <Text style={styles.error}>{errors.general}</Text>}
      {/* Render Itinerary */}
      {itinerary && (
        <FlatList
          style={{ marginTop: 16 }}
          data={itinerary.days}
          keyExtractor={item => String(item.day)}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.dayText}>Day {item.day}</Text>
              {item.segments.map((s, idx) => (
                <View key={idx} style={styles.segmentContainer}>
                  <Text style={styles.time}>{s.time}</Text>
                  <Text style={styles.poiName}>{s.poi.name}</Text>
                  <Text style={styles.address}>{s.poi.address}</Text>
                  <Text style={styles.notes}>{s.notes}</Text>
                  {s.travel_time_minutes > 0 && (
                    <Text style={styles.travel}>
                      Travel Time: {s.travel_time_minutes} mins
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    marginBottom: 4,
    backgroundColor: '#fff',
  },
  error: {
    color: '#ef4444',
    fontSize: 12,
    marginBottom: 6,
  },
  button: {
    backgroundColor: '#2563eb',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
    elevation: 2,
  },
  dayText: {
    fontWeight: '700',
    fontSize: 18,
    marginBottom: 10,
    color: '#1e293b',
  },
  segmentContainer: {
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#2563eb',
    paddingLeft: 10,
  },
  time: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  poiName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  address: {
    fontSize: 13,
    color: '#6b7280',
  },
  notes: {
    fontSize: 13,
    fontStyle: 'italic',
    color: '#374151',
    marginTop: 4,
  },
  travel: {
    fontSize: 12,
    color: '#ef4444',
    marginTop: 2,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
  },
});
