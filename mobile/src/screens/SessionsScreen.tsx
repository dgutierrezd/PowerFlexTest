import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import SessionCard from '../components/SessionCard';
import FilterBar from '../components/FilterBar';
import { filterSessions, getSessions } from '../services/api';
import { Colors } from '../theme/colors';
import { SessionResponse, SessionsStackParamList } from '../types';

type Props = {
  navigation: NativeStackNavigationProp<SessionsStackParamList, 'SessionList'>;
};

type FilterState = { operator: 'gt' | 'lt'; value: number } | null;

export default function SessionsScreen({ navigation }: Props) {
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterState>(null);

  const loadSessions = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await getSessions();
      setSessions(data);
    } catch {
      setError('Could not load sessions. Make sure the backend is running on port 8000.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleRefresh = () => {
    setRefreshing(true);
    if (activeFilter) {
      handleFilter(activeFilter.operator, activeFilter.value, true);
    } else {
      loadSessions(true);
    }
  };

  const handleFilter = async (
    operator: 'gt' | 'lt',
    value: number,
    silent = false,
  ) => {
    if (!silent) setFilterLoading(true);
    setError(null);
    try {
      const result = await filterSessions(operator, value);
      setSessions(result.sessions);
      setActiveFilter({ operator, value });
    } catch {
      setError('Filter request failed. Check the backend is running.');
    } finally {
      setFilterLoading(false);
      setRefreshing(false);
    }
  };

  const handleClearFilter = () => {
    setActiveFilter(null);
    loadSessions();
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading sessions…</Text>
        <Text style={styles.loadingSubtext}>Fetching all session data</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FilterBar
        onFilter={handleFilter}
        onClear={handleClearFilter}
        loading={filterLoading}
        activeFilter={activeFilter}
      />

      {error ? (
        <View style={styles.errorBox}>
          <Ionicons name="warning-outline" size={18} color={Colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={sessions}
        keyExtractor={(item) => String(item._id)}
        renderItem={({ item }) => (
          <SessionCard
            session={item}
            onPress={() =>
              navigation.navigate('SessionDetail', { sessionId: item._id })
            }
          />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="battery-dead-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyText}>
              {activeFilter ? 'No sessions match this filter.' : 'No sessions found.'}
            </Text>
          </View>
        }
        ListHeaderComponent={
          sessions.length > 0 ? (
            <Text style={styles.countText}>
              {sessions.length} session{sessions.length !== 1 ? 's' : ''}
              {activeFilter
                ? ` — energy ${activeFilter.operator === 'gt' ? '>' : '<'} ${activeFilter.value} kWh`
                : ''}
            </Text>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgPrimary,
    paddingTop: 8,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bgPrimary,
    gap: 8,
  },
  loadingText: { color: Colors.textSecondary, fontSize: 15, fontWeight: '600' },
  loadingSubtext: { color: Colors.textMuted, fontSize: 12 },
  list: { paddingBottom: 24 },
  countText: {
    color: Colors.textMuted,
    fontSize: 12,
    marginHorizontal: 16,
    marginBottom: 4,
    marginTop: 4,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 80,
  },
  emptyText: { color: Colors.textMuted, fontSize: 15 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#2D1015',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.error,
    padding: 10,
  },
  errorText: { color: Colors.error, fontSize: 13, flex: 1 },
});
