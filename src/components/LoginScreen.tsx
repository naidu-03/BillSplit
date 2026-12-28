import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { supabase } from '../lib/supabase';
import { useColors } from '../lib/ThemeContext';
import { RADIUS, SPACING, glossyCard } from '../lib/theme';

export default function LoginScreen() {
  const C = useColors();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function submit() {
    setErrorMsg(null);
    setInfoMsg(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Please fill in both email and password.');
      return;
    }
    setLoading(true);
    try {
      const { data, error } = mode === 'login'
        ? await supabase.auth.signInWithPassword({ email: trimmedEmail, password })
        : await supabase.auth.signUp({ email: trimmedEmail, password });
      if (error) {
        setErrorMsg(error.message);
      } else if (mode === 'signup' && !data.session) {
        setInfoMsg('Check your email to confirm your account, then sign in.');
      }
    } catch (e: any) {
      setErrorMsg(e?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function toggleMode() {
    setErrorMsg(null);
    setInfoMsg(null);
    setMode(mode === 'login' ? 'signup' : 'login');
  }

  const s = styles(C);
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.wrap}>
      <View style={s.card}>
        <Text style={s.logo}>BillSplit</Text>
        <Text style={s.sub}>{mode === 'login' ? 'Sign in to continue' : 'Create your account'}</Text>

        {errorMsg ? (
          <View style={[s.banner, { backgroundColor: C.dangerBg, borderColor: C.danger }]}>
            <Text style={[s.bannerTxt, { color: C.danger }]}>{errorMsg}</Text>
          </View>
        ) : null}

        {infoMsg ? (
          <View style={[s.banner, { backgroundColor: C.greenBg, borderColor: C.greenBorder }]}>
            <Text style={[s.bannerTxt, { color: C.green }]}>{infoMsg}</Text>
          </View>
        ) : null}

        <TextInput
          style={s.input}
          placeholder="Email"
          placeholderTextColor={C.text3}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          returnKeyType="next"
        />
        <TextInput
          style={s.input}
          placeholder="Password"
          placeholderTextColor={C.text3}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          returnKeyType="done"
          onSubmitEditing={submit}
        />
        <TouchableOpacity style={s.btn} onPress={submit} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>{mode === 'login' ? 'Sign in' : 'Create account'}</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={toggleMode} style={{ marginTop: 16, alignItems: 'center' }}>
          <Text style={{ color: C.accent, fontSize: 13 }}>{mode === 'login' ? 'No account? Sign up' : 'Have an account? Sign in'}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = (C: any) => StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },
  card: { ...glossyCard(C), width: '100%', maxWidth: 400, borderRadius: 20, padding: SPACING.xl },
  logo: { fontSize: 28, fontWeight: '800', color: C.text, textAlign: 'center', marginBottom: 4 },
  sub: { fontSize: 13, color: C.text3, textAlign: 'center', marginBottom: SPACING.xl },
  banner: { borderRadius: RADIUS.md, borderWidth: 0.5, padding: 10, marginBottom: 12 },
  bannerTxt: { fontSize: 13, textAlign: 'center' },
  input: { backgroundColor: C.surface1, borderRadius: RADIUS.md, padding: 12, fontSize: 15, color: C.text, marginBottom: 10, borderWidth: 0.5, borderColor: C.border },
  btn: { backgroundColor: C.accent, borderRadius: RADIUS.md, padding: 14, alignItems: 'center', marginTop: 4 },
  btnTxt: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
