import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

const COLORS = {
  groupedBackground: '#F2F2F7',
  card: '#FFFFFF',
  label: '#000000',
  tertiaryLabel: '#8E8E93',
  placeholder: '#C7C7CC',
  separator: '#C6C6C8',
  tint: '#007AFF',
  red: '#FF3B30',
};

const STORAGE_KEY = 'tip-out-rates';
const DEFAULT_RATES = [
  { id: 'busser', label: 'Busser', percentage: '2.2' },
  { id: 'bar', label: 'Bar', percentage: '1.1' },
  { id: 'runner', label: 'Food Runner', percentage: '0.8' },
];

const dollar = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

function formatMoney(value) {
  return dollar.format(Math.round(value));
}

function decimalText(value) {
  const cleaned = value.replace(/[^0-9.]/g, '');
  const [whole, ...decimals] = cleaned.split('.');
  return decimals.length ? `${whole}.${decimals.join('')}` : whole;
}

export default function App() {
  const [salesText, setSalesText] = useState('');
  const [rates, setRates] = useState(DEFAULT_RATES);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    async function loadRates() {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        const parsed = saved ? JSON.parse(saved) : null;
        if (Array.isArray(parsed)) setRates(parsed);
      } catch {
        // Keep the defaults if saved settings cannot be read.
      } finally {
        setStorageReady(true);
      }
    }

    loadRates();
  }, []);

  useEffect(() => {
    if (storageReady) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(rates));
  }, [rates, storageReady]);

  const sales = Number.parseFloat(salesText) || 0;
  const amounts = rates.map((rate) => ({
    ...rate,
    amount: Math.round(sales * ((Number.parseFloat(rate.percentage) || 0) / 100)),
  }));
  const total = amounts.reduce((sum, rate) => sum + rate.amount, 0);

  function updateRate(id, field, value) {
    setRates((current) =>
      current.map((rate) =>
        rate.id === id
          ? { ...rate, [field]: field === 'percentage' ? decimalText(value) : value }
          : rate,
      ),
    );
  }

  function addRate() {
    setRates((current) => [
      ...current,
      { id: `${Date.now()}`, label: 'New Role', percentage: '' },
    ]);
  }

  function removeRate(id) {
    setRates((current) => current.filter((rate) => rate.id !== id));
  }

  function restoreDefaults() {
    Alert.alert(
      'Restore Default Rates?',
      'This will replace your custom tip-out settings.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Restore', style: 'destructive', onPress: () => setRates(DEFAULT_RATES) },
      ],
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="dark" />
      <SafeAreaView style={styles.flex}>
        {settingsOpen ? (
          <Settings
            rates={rates}
            onChange={updateRate}
            onAdd={addRate}
            onRemove={removeRate}
            onRestore={restoreDefaults}
            onDone={() => setSettingsOpen(false)}
          />
        ) : (
          <Calculator
            salesText={salesText}
            onSalesChange={(value) => setSalesText(decimalText(value))}
            onClear={() => setSalesText('')}
            onSettings={() => setSettingsOpen(true)}
            amounts={amounts}
            total={total}
          />
        )}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

function Calculator({ salesText, onSalesChange, onClear, onSettings, amounts, total }) {
  const sales = Number.parseFloat(salesText) || 0;
  const hasValue = salesText.length > 0;

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.navHeader}>
        <View>
          <Text style={styles.navEyebrow}>Tip-Out</Text>
          <Text style={styles.navTitle}>Calculator</Text>
        </View>
        <Pressable
          onPress={onSettings}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Settings"
          style={styles.settingsButton}
        >
          <SettingsGlyph />
        </Pressable>
      </View>

      <View style={styles.totalCard} accessibilityLiveRegion="polite">
        <Text style={styles.totalLabel}>Total Tip-Out</Text>
        <Text style={styles.totalAmount}>{formatMoney(total)}</Text>
        <Text style={styles.totalCaption}>
          {hasValue ? `${formatMoney(sales)} in sales` : 'Enter sales to calculate'}
        </Text>
      </View>

      <Text style={styles.groupHeader}>Sales</Text>
      <View style={styles.card}>
        <View style={styles.inputRow}>
          <Text style={styles.currency}>$</Text>
          <TextInput
            value={salesText}
            onChangeText={onSalesChange}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={COLORS.placeholder}
            autoFocus
            autoCorrect={false}
            style={styles.input}
            accessibilityLabel="Sales amount"
          />
          {hasValue ? (
            <Pressable onPress={onClear} hitSlop={10} accessibilityLabel="Clear sales amount" style={styles.clearButton}>
              <Text style={styles.clearMark}>x</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <Text style={[styles.groupHeader, styles.breakdownHeader]}>Breakdown</Text>
      <View style={styles.card}>
        {amounts.map(({ id, label, percentage, amount }, index) => (
          <View key={id} style={[styles.row, index < amounts.length - 1 && styles.rowSeparator]}>
            <View style={styles.rowLeft}>
              <Text style={styles.rowLabel}>{label || 'Untitled Role'}</Text>
              <Text style={styles.rowNote}>{percentage || '0'}%</Text>
            </View>
            <Text style={styles.rowAmount}>{formatMoney(amount)}</Text>
          </View>
        ))}
        {amounts.length === 0 ? <Text style={styles.emptyText}>Add a rate in Settings.</Text> : null}
      </View>

      <Text style={styles.footer}>
        Each role is calculated and rounded independently to the nearest whole dollar.
      </Text>
    </ScrollView>
  );
}

function SettingsGlyph() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22" fill="none">
      <Line x1="3" y1="6" x2="19" y2="6" stroke={COLORS.tint} strokeWidth="1.8" strokeLinecap="round" />
      <Circle cx="8" cy="6" r="2" fill={COLORS.groupedBackground} stroke={COLORS.tint} strokeWidth="1.8" />
      <Line x1="3" y1="16" x2="19" y2="16" stroke={COLORS.tint} strokeWidth="1.8" strokeLinecap="round" />
      <Circle cx="14" cy="16" r="2" fill={COLORS.groupedBackground} stroke={COLORS.tint} strokeWidth="1.8" />
    </Svg>
  );
}

function Settings({ rates, onChange, onAdd, onRemove, onRestore, onDone }) {
  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.settingsNav}>
        <Text style={styles.settingsTitle}>Settings</Text>
        <Pressable onPress={onDone} hitSlop={10} accessibilityRole="button">
          <Text style={[styles.navAction, styles.doneAction]}>Done</Text>
        </Pressable>
      </View>

      <Text style={styles.groupHeader}>Tip-Out Rates</Text>
      <View style={styles.card}>
        {rates.map((rate, index) => (
          <View key={rate.id} style={[styles.settingsRow, index < rates.length - 1 && styles.rowSeparator]}>
            <TextInput
              value={rate.label}
              onChangeText={(value) => onChange(rate.id, 'label', value)}
              placeholder="Role name"
              placeholderTextColor={COLORS.placeholder}
              style={styles.nameInput}
              returnKeyType="done"
              accessibilityLabel="Role name"
            />
            <View style={styles.percentField}>
              <TextInput
                value={rate.percentage}
                onChangeText={(value) => onChange(rate.id, 'percentage', value)}
                placeholder="0"
                placeholderTextColor={COLORS.placeholder}
                keyboardType="decimal-pad"
                style={styles.percentInput}
                accessibilityLabel={`${rate.label} percentage`}
              />
              <Text style={styles.percentSign}>%</Text>
            </View>
            <Pressable onPress={() => onRemove(rate.id)} hitSlop={8} accessibilityLabel={`Delete ${rate.label}`}>
              <Text style={styles.deleteAction}>Delete</Text>
            </Pressable>
          </View>
        ))}
        <Pressable onPress={onAdd} style={styles.addRow} accessibilityRole="button">
          <Text style={styles.addAction}>Add Rate</Text>
        </Pressable>
      </View>
      <Text style={styles.sectionFooter}>Rates are percentages of total sales and save automatically.</Text>

      <Text style={[styles.groupHeader, styles.settingsSectionHeader]}>Defaults</Text>
      <View style={styles.card}>
        <Pressable onPress={onRestore} style={styles.restoreRow} accessibilityRole="button">
          <Text style={styles.restoreAction}>Restore Cheesecake Factory Defaults</Text>
        </Pressable>
      </View>
      <Text style={styles.sectionFooter}>Busser 2.2%, Bar 1.1%, and Food Runner 0.8%.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.groupedBackground },
  scroll: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 40 },
  navHeader: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between',
    paddingTop: 12, paddingHorizontal: 4, marginBottom: 18,
  },
  navEyebrow: { color: COLORS.tertiaryLabel, fontSize: 13, fontWeight: '500', letterSpacing: 0.2, textTransform: 'uppercase' },
  navTitle: { marginTop: 2, color: COLORS.label, fontSize: 34, fontWeight: '700', letterSpacing: -0.8 },
  navAction: { color: COLORS.tint, fontSize: 17, fontWeight: '400' },
  settingsButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  totalCard: { borderRadius: 14, paddingVertical: 22, paddingHorizontal: 18, marginBottom: 26, backgroundColor: COLORS.card },
  totalLabel: { color: COLORS.tertiaryLabel, fontSize: 13, fontWeight: '600', letterSpacing: 0.3, textTransform: 'uppercase' },
  totalAmount: { marginTop: 6, color: COLORS.label, fontSize: 46, fontWeight: '700', letterSpacing: -1.4 },
  totalCaption: { marginTop: 4, color: COLORS.tertiaryLabel, fontSize: 15 },
  groupHeader: { marginLeft: 16, marginBottom: 8, color: COLORS.tertiaryLabel, fontSize: 13, fontWeight: '500', letterSpacing: 0.2, textTransform: 'uppercase' },
  breakdownHeader: { marginTop: 26 },
  card: { borderRadius: 14, backgroundColor: COLORS.card, overflow: 'hidden' },
  inputRow: { flexDirection: 'row', alignItems: 'center', height: 56, paddingHorizontal: 16 },
  currency: { color: COLORS.tertiaryLabel, fontSize: 22, fontWeight: '400', lineHeight: 28 },
  input: { flex: 1, height: 56, marginLeft: 6, paddingVertical: 0, color: COLORS.label, fontSize: 22, fontWeight: '400', lineHeight: 28, textAlignVertical: 'center', includeFontPadding: false },
  clearButton: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.tertiaryLabel },
  clearMark: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', lineHeight: 17 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 16 },
  rowSeparator: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.separator },
  rowLeft: { flex: 1 },
  rowLabel: { color: COLORS.label, fontSize: 17, fontWeight: '400', letterSpacing: -0.2 },
  rowNote: { marginTop: 1, color: COLORS.tertiaryLabel, fontSize: 12 },
  rowAmount: { color: COLORS.label, fontSize: 17, fontWeight: '600', letterSpacing: -0.2 },
  emptyText: { padding: 16, color: COLORS.tertiaryLabel, fontSize: 15 },
  footer: { marginHorizontal: 16, marginTop: 12, color: COLORS.tertiaryLabel, fontSize: 12, lineHeight: 16 },
  settingsNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, paddingHorizontal: 4, marginBottom: 30 },
  settingsTitle: { color: COLORS.label, fontSize: 34, fontWeight: '700', letterSpacing: -0.8 },
  doneAction: { fontWeight: '600' },
  settingsRow: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingHorizontal: 16 },
  nameInput: { flex: 1, height: 48, paddingVertical: 0, color: COLORS.label, fontSize: 17 },
  percentField: { flexDirection: 'row', alignItems: 'center', marginLeft: 10 },
  percentInput: { width: 48, height: 48, paddingVertical: 0, color: COLORS.label, fontSize: 17, textAlign: 'right' },
  percentSign: { marginLeft: 2, color: COLORS.tertiaryLabel, fontSize: 17 },
  deleteAction: { marginLeft: 14, color: COLORS.red, fontSize: 14 },
  addRow: { minHeight: 50, justifyContent: 'center', paddingHorizontal: 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.separator },
  addAction: { color: COLORS.tint, fontSize: 17 },
  sectionFooter: { marginHorizontal: 16, marginTop: 8, color: COLORS.tertiaryLabel, fontSize: 12, lineHeight: 16 },
  settingsSectionHeader: { marginTop: 28 },
  restoreRow: { minHeight: 50, justifyContent: 'center', paddingHorizontal: 16 },
  restoreAction: { color: COLORS.red, fontSize: 17 },
});
