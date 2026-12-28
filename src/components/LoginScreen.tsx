import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator, Alert } from 'react-native';
import { supabase } from '../lib/supabase';
import { useColors } from '../lib/ThemeContext';
import { RADIUS, SPACING } from '../lib/theme';

export default function LoginScreen() {
  const C = useColors();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup'>('login');

  async function submit() {
    if (!email || !password) { Alert.alert('Fill in both fields'); return; }
    setLoading(true);
    const { error } = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    setLoading(false);
    if (error) Alert.alert('Error', error.message);
    else if (mode === 'signup') Alert.alert('Check your email', 'Confirm your account to continue.');
  }

  const s = styles(C);
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.wrap}>
      <View style={s.card}>
        <Text style={s.logo}>BillSplit</Text>
        <Text style={s.sub}>{mode === 'login' ? 'Sign in to continue' : 'Create your account'}</Text>
        <TextInput style={s.input} placeholder="Email" placeholderTextColor={C.text3} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <TextInput style={s.input} placeholder="Password" placeholderTextColor={C.text3} value={password} onChangeText={setPassword} secureTextEntry />
        <TouchableOpacity style={s.btn} onPress={submit} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>{mode === 'login' ? 'Sign in' : 'Create account'}</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setMode(mode === 'login' ? 'signup' : 'login')} style={{ marginTop: 16, alignItems: 'center' }}>
          <Text style={{ color: C.accent, fontSize: 13 }}>{mode === 'login' ? 'No account? Sign up' : 'Have an account? Sign in'}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = (C: any) => StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', padding: SPACING.xl },
  card: { backgroundColor: C.surface, borderRadius: 16, padding: SPACING.xl, borderWidth: 0.5, borderColor: C.border },
  logo: { fontSize: 28, fontWeight: '800', color: C.text, textAlign: 'center', marginBottom: 4 },
  sub: { fontSize: 13, color: C.text3, textAlign: 'center', marginBottom: SPACING.xl },
  input: { backgroundColor: C.surface1, borderRadius: RADIUS.md, padding: 12, fontSize: 15, color: C.text, marginBottom: 10, borderWidth: 0.5, borderColor: C.border },
  btn: { backgroundColor: C.text, borderRadius: RADIUS.md, padding: 14, alignItems: 'center', marginTop: 4 },
  btnTxt: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
