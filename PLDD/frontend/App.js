import React, { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

import SettingsScreen from './src/screens/SettingsScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import TasksScreen from './src/screens/TasksScreen';
import GoalsScreen from './src/screens/GoalsScreen';
import ExpensesScreen from './src/screens/ExpensesScreen';
import StudyTrackerScreen from './src/screens/StudyTrackerScreen';
import NotesScreen from './src/screens/NotesScreen';
import CalendarScreen from './src/screens/CalendarScreen';
import RemindersScreen from './src/screens/RemindersScreen';

import { enablePushNotifications } from './src/utils/pushNotifications';

const API_URL = 'http://127.0.0.1:8000';

const C = {
  background: '#F8F7FC',
  primary: '#7046A5',
  primaryLight: '#EEE7F7',
  heading: '#29233A',
  text: '#817A8D',
  border: '#E9E3F0',
  white: '#FFFFFF',
  input: '#FCFAFD',
  success: '#39866B',
  error: '#C65C68',
};

export default function App() {
  const [screen, setScreen] = useState('welcome');

  const [fullName, setFullName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [message, setMessage] = useState('');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginMessage, setLoginMessage] = useState('');

  const [loading, setLoading] = useState(false);
  const [accessToken, setAccessToken] = useState('');
  const [userName, setUserName] = useState('');
  const [isRestoring, setIsRestoring] = useState(true);

  const [pushLoading, setPushLoading] = useState(false);
  const [pushMessage, setPushMessage] = useState('');
  const [pushEnabled, setPushEnabled] = useState(false);

  const [darkMode, setDarkMode] = useState(false);

  const [showFirstTimeWelcome, setShowFirstTimeWelcome] = useState(false);
  const [welcomeSaving, setWelcomeSaving] = useState(false);
  const [welcomeError, setWelcomeError] = useState('');

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem('lifesync_dark_mode');
        setDarkMode(savedTheme === 'true');
      } catch (error) {
        console.log('Theme loading error:', error);
      }
    };

    loadTheme();
  }, []);

  // RESTORE SESSION
  useEffect(() => {
    const restoreSession = async () => {
      try {
        let savedAccess = await AsyncStorage.getItem('lifesync_access');
        const savedRefresh = await AsyncStorage.getItem('lifesync_refresh');

        if (!savedAccess && !savedRefresh) return;

        let profileResponse = null;

        if (savedAccess) {
          profileResponse = await fetch(`${API_URL}/api/users/me/`, {
            headers: {
              Authorization: `Bearer ${savedAccess}`,
            },
          });
        }

        if ((!profileResponse || !profileResponse.ok) && savedRefresh) {
          const refreshResponse = await fetch(
            `${API_URL}/api/token/refresh/`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ refresh: savedRefresh }),
            }
          );

          if (refreshResponse.ok) {
            const refreshData = await refreshResponse.json();
            savedAccess = refreshData.access;

            await AsyncStorage.setItem('lifesync_access', savedAccess);

            if (refreshData.refresh) {
              await AsyncStorage.setItem(
                'lifesync_refresh',
                refreshData.refresh
              );
            }

            profileResponse = await fetch(`${API_URL}/api/users/me/`, {
              headers: {
                Authorization: `Bearer ${savedAccess}`,
              },
            });
          }
        }

        if (profileResponse && profileResponse.ok && savedAccess) {
          const profileData = await profileResponse.json();

          setAccessToken(savedAccess);
          setUserName(profileData.display_name || profileData.username);
          setShowFirstTimeWelcome(profileData.has_seen_welcome === false);
          setScreen('dashboard');
        } else {
          await AsyncStorage.multiRemove([
            'lifesync_access',
            'lifesync_refresh',
          ]);

          setAccessToken('');
          setUserName('');
          setShowFirstTimeWelcome(false);
        }
      } catch (error) {
        console.log('Session restoration error:', error);
      } finally {
        setIsRestoring(false);
      }
    };

    restoreSession();
  }, []);

  // REGISTER
  const handleRegister = async () => {
    if (!fullName.trim() || !registerEmail.trim() || !registerPassword) {
      setMessage('Please fill in all fields.');
      return;
    }

    if (registerPassword.length < 8) {
      setMessage('Password must contain at least 8 characters.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API_URL}/api/users/register/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: registerEmail.trim().toLowerCase().split('@')[0],
          email: registerEmail.trim().toLowerCase(),
          password: registerPassword,
          display_name: fullName.trim(),
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage('Account created successfully! You can now log in.');
        setFullName('');
        setRegisterEmail('');
        setRegisterPassword('');
        setShowRegisterPassword(false);
      } else {
        const errors = Object.values(data).flat().join(' ');
        setMessage(errors || 'Registration failed.');
      }
    } catch (error) {
      console.log('Registration error:', error);
      setMessage('Cannot connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // LOGIN
  const handleLogin = async () => {
    const cleanedEmail = loginEmail.trim().toLowerCase();

    // Check that both fields are filled in
    if (!cleanedEmail || !loginPassword.trim()) {
      setLoginMessage('Email address and password are both required.');
      return;
    }

    // Validate email format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanedEmail)) {
      setLoginMessage('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setLoginMessage('');

    try {
      const username = cleanedEmail.split('@')[0];

      const response = await fetch(`${API_URL}/api/token/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          password: loginPassword,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        const profileResponse = await fetch(`${API_URL}/api/users/me/`, {
          headers: {
            Authorization: `Bearer ${data.access}`,
          },
        });

        if (profileResponse.ok) {
          const profileData = await profileResponse.json();

          await AsyncStorage.setItem('lifesync_access', data.access);

          if (data.refresh) {
            await AsyncStorage.setItem('lifesync_refresh', data.refresh);
          }

          setAccessToken(data.access);
          setUserName(profileData.display_name || profileData.username);
          setShowFirstTimeWelcome(profileData.has_seen_welcome === false);

          setWelcomeError('');
          setLoginPassword('');
          setShowLoginPassword(false);
          setPushMessage('');
          setPushEnabled(false);
          setScreen('dashboard');
        } else {
          setLoginMessage('Could not load your profile.');
        }
      } else {
        setLoginMessage('Invalid email or password.');
      }
    } catch (error) {
      console.log('Login error:', error);
      setLoginMessage('Cannot connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // FINISH FIRST-TIME WELCOME
  const handleFinishWelcome = async () => {
    if (!accessToken || welcomeSaving) return;

    setWelcomeSaving(true);
    setWelcomeError('');

    try {
      const response = await fetch(`${API_URL}/api/users/me/`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ has_seen_welcome: true }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Could not save welcome status.');
      }

      setShowFirstTimeWelcome(false);
    } catch (error) {
      console.log('Welcome update error:', error);
      setWelcomeError('Could not save your progress. Please try again.');
    } finally {
      setWelcomeSaving(false);
    }
  };

  // NOTIFICATIONS
  const handleEnableNotifications = async () => {
    if (!accessToken) {
      setPushMessage('Please log in again to enable notifications.');
      return;
    }

    setPushLoading(true);
    setPushMessage('');

    try {
      const result = await enablePushNotifications(accessToken);
      setPushMessage(result.message);

      if (result.success) setPushEnabled(true);
    } catch (error) {
      console.log('Notification setup error:', error);
      setPushMessage('Could not enable browser notifications.');
    } finally {
      setPushLoading(false);
    }
  };

  // LOGOUT
  const handleLogout = async () => {
    try {
      await AsyncStorage.multiRemove([
        'lifesync_access',
        'lifesync_refresh',
      ]);
    } catch (error) {
      console.log('Logout storage error:', error);
    }

    setAccessToken('');
    setUserName('');
    setLoginEmail('');
    setLoginPassword('');
    setShowLoginPassword(false);
    setLoginMessage('');
    setPushMessage('');
    setPushEnabled(false);
    setShowFirstTimeWelcome(false);
    setWelcomeError('');
    setScreen('welcome');
  };

  // LOADING
  if (isRestoring) {
    return (
      <View style={styles.loadingScreen}>
        <Text style={styles.logo}>✦ LifeSync</Text>
        <ActivityIndicator color={C.primary} size="large" style={{ marginTop: 20 }} />
        <Text style={styles.loadingText}>Restoring your workspace...</Text>
      </View>
    );
  }

  // WELCOME
  const renderWelcomePage = () => (
    <ScrollView style={styles.page} contentContainerStyle={styles.welcomeContent}>
      <View style={styles.navbar}>
        <Text style={styles.logo}>✦ LifeSync</Text>

        <TouchableOpacity onPress={() => setScreen('login')}>
          <Text style={styles.navLogin}>Log In</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroText}>
          <View style={styles.eyebrow}>
            <Text style={styles.eyebrowText}>YOUR PERSONAL LIFE DASHBOARD</Text>
          </View>

          <Text style={styles.heroTitle}>
            Make space for what matters.
          </Text>

          <Text style={styles.heroDescription}>
            One place to organize your tasks, track your studies,
            manage expenses and achieve your goals.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => setScreen('register')}
          >
            <Text style={styles.primaryButtonText}>Get Started →</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => setScreen('login')}
          >
            <Text style={styles.secondaryButtonText}>I already have an account</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.heroVisual}>
          <View style={styles.visualCircle} />

          <View style={styles.previewCard}>
            <Text style={styles.previewLogo}>✦ LifeSync</Text>
            <Text style={styles.previewHeading}>Your day, in sync.</Text>
            <Text style={styles.previewSub}>A little progress adds up.</Text>

            <View style={styles.previewBanner}>
              <Text style={styles.previewBannerTitle}>Make today count.</Text>
              <Text style={styles.previewBannerSub}>Everything starts here.</Text>
            </View>

            <Text style={styles.previewSection}>Your life, organized</Text>

            <View style={styles.previewGrid}>
              {[
                ['☑', 'Tasks', '#F0EAF8'],
                ['📖', 'Study', '#E9F0F8'],
                ['◈', 'Expenses', '#F9EEE8'],
                ['✧', 'Goals', '#EAF2EC'],
              ].map((item, index) => (
                <View
                  key={index}
                  style={[styles.previewTile, { backgroundColor: item[2] }]}
                >
                  <Text style={styles.tileIcon}>{item[0]}</Text>
                  <Text style={styles.tileText}>{item[1]}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.previewQuote}>
              Create a life that feels as good as it looks.
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.featuresSection}>
        <Text style={styles.sectionEyebrow}>EVERYTHING IN ONE PLACE</Text>
        <Text style={styles.sectionTitle}>One space. Every part of your life.</Text>
        <Text style={styles.sectionDescription}>
          Less scattered. More intentional. More in control.
        </Text>

        <View style={styles.featureGrid}>
          {[
            ['☑', 'Task Management', 'Turn plans into action.'],
            ['📚', 'Study Tracker', 'Make learning a habit.'],
            ['◈', 'Expense Manager', 'Understand your finances.'],
            ['✎', 'Notes', 'Keep your thoughts together.'],
            ['✧', 'Goals', 'Make progress visible.'],
            ['▦', 'Calendar & Reminders', 'Stay ahead of your day.'],
          ].map((item, index) => (
            <View style={styles.featureCard} key={index}>
              <Text style={styles.featureIcon}>{item[0]}</Text>
              <Text style={styles.featureTitle}>{item[1]}</Text>
              <Text style={styles.featureDescription}>{item[2]}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.logo}>✦ LifeSync</Text>
        <Text style={styles.footerText}>Your Personal Digital Life Dashboard</Text>
      </View>
    </ScrollView>
  );

  // LOGIN
  const renderLoginPage = () => (
    <ScrollView style={styles.page} contentContainerStyle={styles.authScroll}>
      <View style={styles.authWrapper}>
        <TouchableOpacity onPress={() => setScreen('welcome')}>
          <Text style={styles.backLink}>← Back to LifeSync</Text>
        </TouchableOpacity>

        <View style={styles.authCard}>
          <Text style={styles.logo}>✦ LifeSync</Text>
          <Text style={styles.authTitle}>Welcome back.</Text>
          <Text style={styles.authDescription}>
            Your plans and progress are waiting for you.
          </Text>

          <Text style={styles.inputLabel}>
            Email address <Text style={styles.requiredMark}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder="you@example.com"
            placeholderTextColor="#A79DB1"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={loginEmail}
            onChangeText={(value) => {
              setLoginEmail(value);
              setLoginMessage('');
            }}
          />

          <Text style={styles.inputLabel}>
            Password <Text style={styles.requiredMark}>*</Text>
          </Text>
          <View style={styles.passwordWrapper}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Enter your password"
              placeholderTextColor="#A79DB1"
              secureTextEntry={!showLoginPassword}
              autoCapitalize="none"
              autoCorrect={false}
              value={loginPassword}
              onChangeText={(value) => {
                setLoginPassword(value);
                setLoginMessage('');
              }}
            />
            <TouchableOpacity
              onPress={() => setShowLoginPassword(!showLoginPassword)}
            >
              <Text style={styles.eyeIcon}>
                {showLoginPassword ? '🙈' : '👁'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.primaryButton, styles.fullButton, loading && styles.disabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.primaryButtonText}>
              {loading ? 'Logging in...' : 'Log In →'}
            </Text>
          </TouchableOpacity>

          {loginMessage !== '' && (
            <Text style={styles.message}>{loginMessage}</Text>
          )}

          <Text style={styles.switchText}>
            New to LifeSync?{' '}
            <Text
              style={styles.linkText}
              onPress={() => {
                setLoginMessage('');
                setScreen('register');
              }}
            >
              Create an account
            </Text>
          </Text>
        </View>
      </View>
    </ScrollView>
  );

  // REGISTER
  const renderRegisterPage = () => (
    <ScrollView style={styles.page} contentContainerStyle={styles.authScroll}>
      <View style={styles.authWrapper}>
        <TouchableOpacity onPress={() => setScreen('welcome')}>
          <Text style={styles.backLink}>← Back to LifeSync</Text>
        </TouchableOpacity>

        <View style={styles.authCard}>
          <Text style={styles.logo}>✦ LifeSync</Text>
          <Text style={styles.authTitle}>Create your account.</Text>
          <Text style={styles.authDescription}>
            Your personal space is just a few steps away.
          </Text>

          <Text style={styles.inputLabel}>Full name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your full name"
            placeholderTextColor="#A79DB1"
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"
          />

          <Text style={styles.inputLabel}>Email address</Text>
          <TextInput
            style={styles.input}
            placeholder="you@example.com"
            placeholderTextColor="#A79DB1"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={registerEmail}
            onChangeText={setRegisterEmail}
          />

          <Text style={styles.inputLabel}>Password</Text>
          <View style={styles.passwordWrapper}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Create a password"
              placeholderTextColor="#A79DB1"
              secureTextEntry={!showRegisterPassword}
              autoCapitalize="none"
              autoCorrect={false}
              value={registerPassword}
              onChangeText={setRegisterPassword}
            />
            <TouchableOpacity
              onPress={() => setShowRegisterPassword(!showRegisterPassword)}
            >
              <Text style={styles.eyeIcon}>
                {showRegisterPassword ? '🙈' : '👁'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.primaryButton, styles.fullButton, loading && styles.disabled]}
            onPress={handleRegister}
            disabled={loading}
          >
            <Text style={styles.primaryButtonText}>
              {loading ? 'Creating account...' : 'Create Account →'}
            </Text>
          </TouchableOpacity>

          {message !== '' && <Text style={styles.message}>{message}</Text>}

          <Text style={styles.switchText}>
            Already have an account?{' '}
            <Text
              style={styles.linkText}
              onPress={() => {
                setMessage('');
                setScreen('login');
              }}
            >
              Log In
            </Text>
          </Text>
        </View>
      </View>
    </ScrollView>
  );

  // NAVIGATION
  if (screen === 'welcome') return renderWelcomePage();
  if (screen === 'login') return renderLoginPage();
  if (screen === 'register') return renderRegisterPage();

  if (screen === 'dashboard') {
    return (
      <View
        style={[
          styles.dashboardWrapper,
          { backgroundColor: darkMode ? '#151321' : C.background },
        ]}
      >
        {!showFirstTimeWelcome && (
          <View
            style={[
              styles.notificationCard,
              darkMode && { backgroundColor: '#252235', borderColor: '#383348' },
            ]}
          >
            <View style={styles.notificationTextArea}>
              <Text style={[styles.notificationTitle, darkMode && { color: '#F5F1FF' }]}>
                {pushEnabled ? '✓ Browser notifications enabled' : 'Stay on top of your reminders'}
              </Text>
              <Text style={[styles.notificationDescription, darkMode && { color: '#B9AEC9' }]}>
                {pushEnabled
                  ? 'This browser is registered to receive LifeSync reminders.'
                  : 'Allow notifications so LifeSync can alert you about reminders.'}
              </Text>
              {pushMessage !== '' && (
                <Text style={styles.notificationMessage}>{pushMessage}</Text>
              )}
            </View>

            {!pushEnabled && (
              <TouchableOpacity
                style={[styles.notificationButton, pushLoading && styles.disabled]}
                onPress={handleEnableNotifications}
                disabled={pushLoading}
              >
                <Text style={styles.notificationButtonText}>
                  {pushLoading ? 'Enabling...' : 'Enable Notifications'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <DashboardScreen
          userName={userName}
          accessToken={accessToken}
          onNavigate={setScreen}
          onLogout={handleLogout}
          darkMode={darkMode}
          showFirstTimeWelcome={showFirstTimeWelcome}
          onFinishWelcome={handleFinishWelcome}
          welcomeSaving={welcomeSaving}
          welcomeError={welcomeError}
        />
      </View>
    );
  }

  if (screen === 'settings') {
    return (
      <SettingsScreen
        accessToken={accessToken}
        userName={userName}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onLogout={handleLogout}
        onBack={() => setScreen('dashboard')}
      />
    );
  }

  const screenProps = {
    accessToken,
    onBack: () => setScreen('dashboard'),
    darkMode,
  };

  if (screen === 'tasks') return <TasksScreen {...screenProps} />;
  if (screen === 'goals') return <GoalsScreen {...screenProps} />;
  if (screen === 'expenses') return <ExpensesScreen {...screenProps} />;
  if (screen === 'study') return <StudyTrackerScreen {...screenProps} />;
  if (screen === 'notes') return <NotesScreen {...screenProps} />;
  if (screen === 'calendar') return <CalendarScreen {...screenProps} />;
  if (screen === 'reminders') return <RemindersScreen {...screenProps} />;

  return renderWelcomePage();
}

// STYLES
const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: C.background,
  },
  loadingText: {
    marginTop: 12,
    color: C.text,
    fontSize: 14,
  },
  page: {
    flex: 1,
    backgroundColor: C.background,
  },
  welcomeContent: {
    flexGrow: 1,
  },
  navbar: {
    minHeight: 76,
    width: '100%',
    maxWidth: 1150,
    alignSelf: 'center',
    paddingHorizontal: 25,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  logo: {
    fontSize: 27,
    fontWeight: 'bold',
    color: C.primary,
  },
  navLogin: {
    color: C.primary,
    fontWeight: 'bold',
    fontSize: 14,
    padding: 12,
  },
  hero: {
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    paddingHorizontal: 30,
    paddingVertical: 65,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 35,
  },
  heroText: {
    flex: 1,
    minWidth: 280,
  },
  eyebrow: {
    backgroundColor: C.primaryLight,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 30,
    alignSelf: 'flex-start',
  },
  eyebrowText: {
    color: C.primary,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  heroTitle: {
    fontSize: 38,
    lineHeight: 49,
    fontWeight: 'bold',
    color: C.heading,
    marginTop: 25,
    maxWidth: 480,
  },
  heroDescription: {
    color: C.text,
    fontSize: 16,
    lineHeight: 26,
    marginTop: 17,
    maxWidth: 460,
  },
  primaryButton: {
    backgroundColor: C.primary,
    paddingHorizontal: 25,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 27,
  },
  primaryButtonText: {
    color: C.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  secondaryButton: {
    marginTop: 15,
    paddingVertical: 10,
    alignSelf: 'flex-start',
  },
  secondaryButtonText: {
    color: C.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  heroVisual: {
    flex: 1,
    minWidth: 280,
    minHeight: 390,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 15,
  },
  visualCircle: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: '#EDE5F6',
  },
  previewCard: {
    width: '100%',
    maxWidth: 370,
    padding: 23,
    backgroundColor: C.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    elevation: 5,
  },
  previewLogo: {
    color: C.primary,
    fontWeight: 'bold',
    fontSize: 15,
  },
  previewHeading: {
    color: C.heading,
    fontWeight: 'bold',
    fontSize: 23,
    marginTop: 23,
  },
  previewSub: {
    color: C.text,
    fontSize: 12,
    marginTop: 6,
  },
  previewBanner: {
    backgroundColor: C.primaryLight,
    padding: 17,
    borderRadius: 13,
    marginTop: 20,
  },
  previewBannerTitle: {
    color: C.primary,
    fontWeight: 'bold',
    fontSize: 16,
  },
  previewBannerSub: {
    color: C.text,
    fontSize: 11,
    marginTop: 5,
  },
  previewSection: {
    color: C.heading,
    fontWeight: 'bold',
    fontSize: 13,
    marginTop: 22,
    marginBottom: 12,
  },
  previewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  previewTile: {
    width: '47%',
    flexGrow: 1,
    padding: 14,
    borderRadius: 11,
  },
  tileIcon: {
    fontSize: 20,
  },
  tileText: {
    color: C.heading,
    fontWeight: 'bold',
    marginTop: 8,
    fontSize: 13,
  },
  previewQuote: {
    color: C.text,
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 20,
    lineHeight: 18,
  },
  featuresSection: {
    backgroundColor: '#F1EDF6',
    paddingHorizontal: 25,
    paddingVertical: 55,
    alignItems: 'center',
  },
  sectionEyebrow: {
    color: C.primary,
    fontWeight: 'bold',
    fontSize: 10,
    letterSpacing: 1.5,
  },
  sectionTitle: {
    color: C.heading,
    fontSize: 25,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 12,
  },
  sectionDescription: {
    color: C.text,
    fontSize: 13,
    marginTop: 10,
    textAlign: 'center',
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
    marginTop: 30,
    maxWidth: 950,
  },
  featureCard: {
    width: 175,
    backgroundColor: C.white,
    padding: 19,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
  },
  featureIcon: {
    fontSize: 25,
  },
  featureTitle: {
    fontSize: 13,
    color: C.heading,
    fontWeight: 'bold',
    marginTop: 12,
  },
  featureDescription: {
    fontSize: 11,
    color: C.text,
    marginTop: 6,
    lineHeight: 17,
  },
  footer: {
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  footerText: {
    color: C.text,
    fontSize: 11,
  },
  authScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 30,
  },
  authWrapper: {
    width: '100%',
    maxWidth: 470,
    alignSelf: 'center',
    paddingHorizontal: 22,
  },
  backLink: {
    color: C.primary,
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 22,
  },
  authCard: {
    backgroundColor: C.white,
    padding: 30,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    elevation: 4,
  },
  authTitle: {
    color: C.heading,
    fontSize: 29,
    fontWeight: 'bold',
    marginTop: 28,
  },
  authDescription: {
    color: C.text,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 9,
    marginBottom: 15,
  },
  inputLabel: {
    color: C.heading,
    fontWeight: '600',
    fontSize: 13,
    marginTop: 18,
    marginBottom: 8,
  },
  requiredMark: {
    color: C.error,
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 11,
    padding: 15,
    fontSize: 14,
    backgroundColor: C.input,
    color: C.heading,
    outlineStyle: 'none',
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 11,
    backgroundColor: C.input,
    paddingRight: 13,
  },
  passwordInput: {
    flex: 1,
    padding: 15,
    fontSize: 14,
    color: C.heading,
    outlineStyle: 'none',
  },
  eyeIcon: {
    fontSize: 19,
    padding: 5,
  },
  fullButton: {
    width: '100%',
    marginTop: 27,
  },
  disabled: {
    opacity: 0.65,
  },
  switchText: {
    textAlign: 'center',
    color: C.text,
    fontSize: 12,
    marginTop: 25,
  },
  linkText: {
    color: C.primary,
    fontWeight: 'bold',
  },
  message: {
    textAlign: 'center',
    color: C.error,
    fontSize: 12,
    marginTop: 15,
    lineHeight: 19,
  },
  dashboardWrapper: {
    flex: 1,
  },
  notificationCard: {
    backgroundColor: C.primaryLight,
    marginHorizontal: 20,
    marginTop: 15,
    marginBottom: 10,
    padding: 16,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  notificationTextArea: {
    flex: 1,
    minWidth: 200,
  },
  notificationTitle: {
    color: C.heading,
    fontSize: 14,
    fontWeight: 'bold',
  },
  notificationDescription: {
    color: C.text,
    fontSize: 12,
    marginTop: 5,
    lineHeight: 18,
  },
  notificationMessage: {
    color: C.primary,
    fontSize: 12,
    marginTop: 7,
    fontWeight: '600',
  },
  notificationButton: {
    backgroundColor: C.primary,
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 9,
  },
  notificationButtonText: {
    color: C.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
});