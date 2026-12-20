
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

  // FIRST-TIME WELCOME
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

  // RESTORE LOGIN SESSION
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
              headers: {
                'Content-Type': 'application/json',
              },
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

          setShowFirstTimeWelcome(
            profileData.has_seen_welcome === false
          );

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

  // REGISTER ACCOUNT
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
        headers: {
          'Content-Type': 'application/json',
        },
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
    if (!loginEmail.trim() || !loginPassword) {
      setLoginMessage('Please enter your email and password.');
      return;
    }

    setLoading(true);
    setLoginMessage('');

    try {
      const username = loginEmail.trim().toLowerCase().split('@')[0];

      const response = await fetch(`${API_URL}/api/token/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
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

          setShowFirstTimeWelcome(
            profileData.has_seen_welcome === false
          );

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

  // SAVE WELCOME COMPLETION IN DATABASE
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
        body: JSON.stringify({
          has_seen_welcome: true,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || 'Could not save your welcome status.'
        );
      }

      setShowFirstTimeWelcome(false);
    } catch (error) {
      console.log('Welcome update error:', error);
      setWelcomeError(
        'Could not save your progress. Please try again.'
      );
    } finally {
      setWelcomeSaving(false);
    }
  };

  // ENABLE BROWSER NOTIFICATIONS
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

      if (result.success) {
        setPushEnabled(true);
      }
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

  if (isRestoring) {
    return (
      <View style={styles.loadingScreen}>
        <Text style={styles.loadingLogo}>✦ LifeSync</Text>
        <Text style={styles.loadingText}>
          Restoring your workspace...
        </Text>
      </View>
    );
  }

  // WELCOME PAGE
  const renderWelcomePage = () => (
    <ScrollView style={styles.page}>
      <View style={styles.container}>
        <View style={styles.navbar}>
          <Text style={styles.logo}>✦ LifeSync</Text>

          <View style={styles.navLinks}>
            <TouchableOpacity onPress={() => setScreen('login')}>
              <Text style={styles.navLogin}>Log in</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.navButton}
              onPress={() => setScreen('register')}
            >
              <Text style={styles.navButtonText}>Get Started ↗</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroLeft}>
            <View style={styles.eyebrow}>
              <Text style={styles.eyebrowText}>
                A BETTER WAY TO MANAGE YOUR DAY
              </Text>
            </View>

            <Text style={styles.heroTitle}>
              Your life has
              {'\n'}
              <Text style={styles.purpleText}>many parts.</Text>
              {'\n'}
              Bring them together.
            </Text>

            <Text style={styles.heroDescription}>
              From everyday tasks to long-term goals,
              make space for everything that matters.
              One organized space, designed around you.
            </Text>

            <View style={styles.heroButtons}>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => setScreen('register')}
              >
                <Text style={styles.primaryButtonText}>
                  Start your journey →
                </Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setScreen('login')}>
                <Text style={styles.secondaryButtonText}>
                  I already have an account
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.trustRow}>
              <Text style={styles.trustIcon}>✦</Text>
              <Text style={styles.trustText}>
                Plan better. Focus deeper. Live smarter.
              </Text>
            </View>
          </View>

          <View style={styles.visualArea}>
            <View style={styles.decorCircle} />

            <View style={styles.dashboardCard}>
              <View style={styles.cardTop}>
                <View>
                  <Text style={styles.cardSmall}>
                    A GLIMPSE INTO YOUR SPACE
                  </Text>
                  <Text style={styles.cardTitle}>Your day, in sync.</Text>
                </View>

                <View style={styles.profileCircle}>
                  <Text style={styles.profileLetter}>✦</Text>
                </View>
              </View>

              <View style={styles.welcomeBanner}>
                <View>
                  <Text style={styles.bannerHeading}>Make today count.</Text>
                  <Text style={styles.bannerSub}>
                    A little progress adds up.
                  </Text>
                </View>
                <Text style={styles.bannerEmoji}>🌷</Text>
              </View>

              <Text style={styles.cardSectionTitle}>
                Your life, organized
              </Text>

              <View style={styles.previewGrid}>
                <View style={[styles.previewItem, styles.taskTile]}>
                  <Text style={styles.tileIcon}>☑</Text>
                  <Text style={styles.tileTitle}>Tasks</Text>
                  <Text style={styles.tileSub}>Plan your day</Text>
                </View>

                <View style={[styles.previewItem, styles.studyTile]}>
                  <Text style={styles.tileIcon}>📖</Text>
                  <Text style={styles.tileTitle}>Study</Text>
                  <Text style={styles.tileSub}>Build consistency</Text>
                </View>

                <View style={[styles.previewItem, styles.moneyTile]}>
                  <Text style={styles.tileIcon}>◈</Text>
                  <Text style={styles.tileTitle}>Expenses</Text>
                  <Text style={styles.tileSub}>Know your spending</Text>
                </View>

                <View style={[styles.previewItem, styles.goalTile]}>
                  <Text style={styles.tileIcon}>✧</Text>
                  <Text style={styles.tileTitle}>Goals</Text>
                  <Text style={styles.tileSub}>Grow every day</Text>
                </View>
              </View>

              <View style={styles.quoteBox}>
                <Text style={styles.quoteMark}>“</Text>
                <Text style={styles.quoteText}>
                  Create a life that feels as good as it looks.
                </Text>
              </View>
            </View>

            <View style={styles.floatingCard}>
              <Text style={styles.floatIcon}>✨</Text>
              <View>
                <Text style={styles.floatTitle}>Your space. Your pace.</Text>
                <Text style={styles.floatSub}>Everything starts here.</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.featuresSection}>
          <Text style={styles.featuresEyebrow}>
            EVERYTHING IN ONE PLACE
          </Text>

          <Text style={styles.featuresTitle}>
            All the little things that make up your life.
          </Text>

          <Text style={styles.featuresDescription}>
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
          <Text style={styles.footerText}>
            Your Personal Digital Life Dashboard
          </Text>
        </View>
      </View>
    </ScrollView>
  );

  // LOGIN PAGE
  const renderLoginPage = () => (
    <ScrollView
      style={styles.authPage}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.authWrapper}>
        <TouchableOpacity onPress={() => setScreen('welcome')}>
          <Text style={styles.backLink}>← Back to LifeSync</Text>
        </TouchableOpacity>

        <View style={styles.authLayout}>
          <View style={styles.authIntro}>
            <Text style={styles.logo}>✦ LifeSync</Text>

            <Text style={styles.authIntroTitle}>
              Good to see you again.
            </Text>

            <Text style={styles.authIntroText}>
              Your plans, progress and everything
              that matters are waiting for you.
            </Text>

            <View style={styles.authDecoration}>
              <Text style={styles.authDecorationIcon}>✦</Text>
              <Text style={styles.authDecorationText}>
                Pick up right where you left off.
              </Text>
            </View>
          </View>

          <View style={styles.authCard}>
            <Text style={styles.formEyebrow}>WELCOME BACK</Text>
            <Text style={styles.formTitle}>Log in to LifeSync</Text>

            <Text style={styles.formDescription}>
              Enter your details to access your account.
            </Text>

            <Text style={styles.inputLabel}>Email address</Text>

            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#A79DB1"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={loginEmail}
              onChangeText={setLoginEmail}
            />

            <Text style={styles.inputLabel}>Password</Text>

            <View style={styles.passwordInputWrapper}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Enter your password"
                placeholderTextColor="#A79DB1"
                secureTextEntry={!showLoginPassword}
                autoCapitalize="none"
                autoCorrect={false}
                value={loginPassword}
                onChangeText={setLoginPassword}
              />

              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowLoginPassword(!showLoginPassword)}
              >
                <Text style={styles.eyeIcon}>
                  {showLoginPassword ? '🙈' : '👁'}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.forgotButton}>
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.authButton, loading && { opacity: 0.7 }]}
              onPress={handleLogin}
              disabled={loading}
            >
              <Text style={styles.authButtonText}>
                {loading ? 'Logging in...' : 'Log in →'}
              </Text>
            </TouchableOpacity>

            {loginMessage !== '' && (
              <Text style={styles.registerMessage}>{loginMessage}</Text>
            )}

            <Text style={styles.switchText}>
              New to LifeSync?
              <Text
                style={styles.switchLink}
                onPress={() => {
                  setLoginMessage('');
                  setScreen('register');
                }}
              >
                {' '}Create an account
              </Text>
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  // REGISTER PAGE
  const renderRegisterPage = () => (
    <ScrollView
      style={styles.authPage}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.authWrapper}>
        <TouchableOpacity onPress={() => setScreen('welcome')}>
          <Text style={styles.backLink}>← Back to LifeSync</Text>
        </TouchableOpacity>

        <View style={styles.authLayout}>
          <View style={styles.authIntro}>
            <Text style={styles.logo}>✦ LifeSync</Text>

            <Text style={styles.authIntroTitle}>
              Make your days count.
            </Text>

            <Text style={styles.authIntroText}>
              Bring your tasks, studies, finances
              and goals into one organized space.
            </Text>

            <View style={styles.authDecoration}>
              <Text style={styles.authDecorationIcon}>🌱</Text>
              <Text style={styles.authDecorationText}>
                A fresh start begins with one small step.
              </Text>
            </View>
          </View>

          <View style={styles.authCard}>
            <Text style={styles.formEyebrow}>GET STARTED</Text>
            <Text style={styles.formTitle}>Create your account</Text>

            <Text style={styles.formDescription}>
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

            <View style={styles.passwordInputWrapper}>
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
                style={styles.eyeButton}
                onPress={() =>
                  setShowRegisterPassword(!showRegisterPassword)
                }
              >
                <Text style={styles.eyeIcon}>
                  {showRegisterPassword ? '🙈' : '👁'}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.authButton, loading && { opacity: 0.7 }]}
              onPress={handleRegister}
              disabled={loading}
            >
              <Text style={styles.authButtonText}>
                {loading ? 'Creating account...' : 'Create account →'}
              </Text>
            </TouchableOpacity>

            {message !== '' && (
              <Text style={styles.registerMessage}>{message}</Text>
            )}

            <Text style={styles.switchText}>
              Already have an account?
              <Text
                style={styles.switchLink}
                onPress={() => {
                  setMessage('');
                  setScreen('login');
                }}
              >
                {' '}Log in
              </Text>
            </Text>
          </View>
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
          {
            backgroundColor: darkMode ? '#151321' : '#F8F6FA',
          },
        ]}
      >
        {!showFirstTimeWelcome && (
          <View
            style={[
              styles.notificationCard,
              darkMode && {
                backgroundColor: '#252235',
                borderColor: '#383348',
              },
            ]}
          >
            <View style={styles.notificationTextArea}>
              <Text
                style={[
                  styles.notificationTitle,
                  darkMode && { color: '#F5F1FF' },
                ]}
              >
                {pushEnabled
                  ? '✓ Browser notifications enabled'
                  : 'Stay on top of your reminders'}
              </Text>

              <Text
                style={[
                  styles.notificationDescription,
                  darkMode && { color: '#B9AEC9' },
                ]}
              >
                {pushEnabled
                  ? 'This browser is registered to receive LifeSync reminders.'
                  : 'Allow notifications so LifeSync can alert you about reminders.'}
              </Text>

              {pushMessage !== '' && (
                <Text style={styles.notificationMessage}>
                  {pushMessage}
                </Text>
              )}
            </View>

            {!pushEnabled && (
              <TouchableOpacity
                style={[
                  styles.notificationButton,
                  pushLoading && { opacity: 0.6 },
                ]}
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

  if (screen === 'tasks') {
    return (
      <TasksScreen
        accessToken={accessToken}
        onBack={() => setScreen('dashboard')}
        darkMode={darkMode}
      />
    );
  }

  if (screen === 'goals') {
    return (
      <GoalsScreen
        accessToken={accessToken}
        onBack={() => setScreen('dashboard')}
        darkMode={darkMode}
      />
    );
  }

  if (screen === 'expenses') {
    return (
      <ExpensesScreen
        accessToken={accessToken}
        onBack={() => setScreen('dashboard')}
        darkMode={darkMode}
      />
    );
  }

  if (screen === 'study') {
    return (
      <StudyTrackerScreen
        accessToken={accessToken}
        onBack={() => setScreen('dashboard')}
        darkMode={darkMode}
      />
    );
  }

  if (screen === 'notes') {
    return (
      <NotesScreen
        accessToken={accessToken}
        onBack={() => setScreen('dashboard')}
        darkMode={darkMode}
      />
    );
  }

  if (screen === 'calendar') {
    return (
      <CalendarScreen
        accessToken={accessToken}
        onBack={() => setScreen('dashboard')}
        darkMode={darkMode}
      />
    );
  }

  if (screen === 'reminders') {
    return (
      <RemindersScreen
        accessToken={accessToken}
        onBack={() => setScreen('dashboard')}
        darkMode={darkMode}
      />
    );
  }

  return renderWelcomePage();
}

// STYLES
const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F6FA',
  },
  loadingLogo: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#7251B5',
  },
  loadingText: {
    marginTop: 12,
    color: '#82778D',
    fontSize: 14,
  },
  page: { flex: 1, backgroundColor: '#F8F6FA' },
  container: {
    maxWidth: 1250,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 35,
  },
  navbar: {
    height: 88,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#EAE5EF',
  },
  logo: { fontSize: 27, fontWeight: 'bold', color: '#7251B5' },
  navLinks: { flexDirection: 'row', alignItems: 'center', gap: 28 },
  navLogin: { color: '#42374F', fontWeight: '600', fontSize: 14 },
  navButton: {
    backgroundColor: '#7251B5',
    paddingHorizontal: 21,
    paddingVertical: 13,
    borderRadius: 9,
  },
  navButtonText: { color: 'white', fontWeight: 'bold' },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 40,
    paddingVertical: 75,
  },
  heroLeft: { flex: 1 },
  eyebrow: {
    backgroundColor: '#EDE6F5',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 30,
    alignSelf: 'flex-start',
    marginBottom: 27,
  },
  eyebrowText: {
    color: '#7251B5',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  heroTitle: {
    fontSize: 49,
    lineHeight: 62,
    fontWeight: 'bold',
    color: '#30263D',
  },
  purpleText: { color: '#805DBD' },
  heroDescription: {
    fontSize: 15,
    lineHeight: 27,
    color: '#7C7288',
    marginTop: 22,
    marginBottom: 28,
    maxWidth: 460,
  },
  heroButtons: { gap: 19, alignItems: 'flex-start' },
  primaryButton: {
    backgroundColor: '#7251B5',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 10,
  },
  primaryButtonText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
  secondaryButtonText: { color: '#7251B5', fontWeight: '600', fontSize: 13 },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 35,
  },
  trustIcon: { color: '#C28B65', fontSize: 17 },
  trustText: { fontSize: 12, color: '#91869D' },
  visualArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingVertical: 15,
  },
  decorCircle: {
    position: 'absolute',
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: '#EAE1F5',
  },
  dashboardCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: 'white',
    padding: 23,
    borderRadius: 22,
    elevation: 7,
    borderWidth: 1,
    borderColor: '#EEE8F3',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardSmall: {
    fontSize: 9,
    color: '#998AA9',
    letterSpacing: 1,
    fontWeight: 'bold',
  },
  cardTitle: { color: '#392B49', fontSize: 23, fontWeight: 'bold', marginTop: 8 },
  profileCircle: {
    height: 42,
    width: 42,
    borderRadius: 21,
    backgroundColor: '#EDE6F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileLetter: { fontSize: 22, color: '#7251B5' },
  welcomeBanner: {
    backgroundColor: '#F0EAF8',
    padding: 18,
    borderRadius: 14,
    marginTop: 22,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bannerHeading: { color: '#49375F', fontSize: 17, fontWeight: 'bold' },
  bannerSub: { color: '#88769B', fontSize: 11, marginTop: 6 },
  bannerEmoji: { fontSize: 34 },
  cardSectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#463650',
    marginTop: 23,
    marginBottom: 12,
  },
  previewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  previewItem: { width: '48%', flexGrow: 1, padding: 14, borderRadius: 12 },
  taskTile: { backgroundColor: '#F0EAF8' },
  studyTile: { backgroundColor: '#E9F0F8' },
  moneyTile: { backgroundColor: '#F9EEE8' },
  goalTile: { backgroundColor: '#EAF2EC' },
  tileIcon: { fontSize: 20 },
  tileTitle: { color: '#40354C', fontSize: 13, fontWeight: 'bold', marginTop: 9 },
  tileSub: { color: '#8A8192', fontSize: 10, marginTop: 4 },
  quoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF8FC',
    padding: 13,
    borderRadius: 11,
    marginTop: 18,
  },
  quoteMark: { fontSize: 27, color: '#9976C5', marginRight: 9 },
  quoteText: { fontSize: 11, color: '#746780', flex: 1, fontStyle: 'italic' },
  floatingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 13,
    elevation: 7,
    marginTop: -12,
    marginLeft: 110,
  },
  floatIcon: { fontSize: 23 },
  floatTitle: { fontSize: 12, fontWeight: 'bold', color: '#45354F' },
  floatSub: { fontSize: 10, color: '#93899D', marginTop: 4 },
  featuresSection: {
    paddingVertical: 55,
    borderTopWidth: 1,
    borderColor: '#EAE5EF',
    alignItems: 'center',
  },
  featuresEyebrow: {
    color: '#805DBD',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  featuresTitle: {
    color: '#352A42',
    fontSize: 27,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 12,
  },
  featuresDescription: {
    color: '#8C8197',
    fontSize: 13,
    marginTop: 10,
    marginBottom: 30,
    textAlign: 'center',
  },
  featureGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14 },
  featureCard: {
    width: 180,
    backgroundColor: 'white',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EEE8F3',
    padding: 19,
  },
  featureIcon: { fontSize: 24 },
  featureTitle: { fontSize: 13, color: '#493A57', fontWeight: 'bold', marginTop: 13 },
  featureDescription: { fontSize: 11, color: '#93899D', marginTop: 6 },
  footer: {
    paddingVertical: 25,
    borderTopWidth: 1,
    borderColor: '#EAE5EF',
    alignItems: 'center',
    gap: 8,
  },
  footerText: { color: '#9A91A4', fontSize: 11 },
  authPage: { flex: 1, backgroundColor: '#F6F3F8' },
  authWrapper: { width: '100%', maxWidth: 1150, alignSelf: 'center', padding: 30 },
  backLink: { color: '#7251B5', fontWeight: 'bold', fontSize: 13, marginBottom: 30 },
  authLayout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 60,
    paddingVertical: 30,
  },
  authIntro: { flex: 1, padding: 25 },
  authIntroTitle: {
    fontSize: 40,
    lineHeight: 49,
    fontWeight: 'bold',
    color: '#352A42',
    marginTop: 55,
  },
  authIntroText: { fontSize: 15, lineHeight: 26, color: '#82778D', marginTop: 18, maxWidth: 400 },
  authDecoration: {
    marginTop: 45,
    backgroundColor: '#EDE6F5',
    padding: 20,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    maxWidth: 360,
  },
  authDecorationIcon: { fontSize: 26 },
  authDecorationText: { color: '#7251B5', fontSize: 13, fontWeight: '600', flex: 1 },
  authCard: {
    flex: 1,
    maxWidth: 450,
    backgroundColor: 'white',
    padding: 35,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EBE5F0',
    elevation: 5,
  },
  formEyebrow: { fontSize: 10, color: '#8060B8', fontWeight: 'bold', letterSpacing: 1.5, marginTop: 12 },
  formTitle: { fontSize: 27, color: '#352A42', fontWeight: 'bold', marginTop: 12 },
  formDescription: { fontSize: 13, color: '#92889D', marginTop: 9, marginBottom: 24, lineHeight: 21 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: '#51465F', marginBottom: 8, marginTop: 17 },
  input: {
    borderWidth: 1,
    borderColor: '#E5DDEB',
    borderRadius: 9,
    padding: 15,
    fontSize: 14,
    backgroundColor: '#FCFAFD',
    color: '#40354B',
    outlineStyle: 'none',
  },
  passwordInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5DDEB',
    borderRadius: 9,
    backgroundColor: '#FCFAFD',
    paddingRight: 12,
  },
  passwordInput: { flex: 1, padding: 15, fontSize: 14, color: '#40354B', outlineStyle: 'none' },
  eyeButton: { paddingHorizontal: 8, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  eyeIcon: { fontSize: 20 },
  forgotButton: { alignSelf: 'flex-end', marginTop: 12 },
  forgotText: { fontSize: 12, color: '#7655B5', fontWeight: '600' },
  authButton: {
    backgroundColor: '#7251B5',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 28,
  },
  authButtonText: { color: 'white', fontSize: 15, fontWeight: 'bold' },
  switchText: { color: '#92889D', textAlign: 'center', fontSize: 12, marginTop: 25 },
  switchLink: { color: '#7251B5', fontWeight: 'bold' },
  registerMessage: { marginTop: 15, color: '#7251B5', fontSize: 13, textAlign: 'center' },
  dashboardWrapper: { flex: 1, backgroundColor: '#F8F6FA' },
  notificationCard: {
    backgroundColor: '#F0EAF8',
    marginHorizontal: 20,
    marginTop: 15,
    marginBottom: 10,
    padding: 16,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E5D9F2',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  notificationTextArea: { flex: 1, minWidth: 200 },
  notificationTitle: { color: '#49375F', fontSize: 14, fontWeight: 'bold' },
  notificationDescription: { color: '#88769B', fontSize: 12, marginTop: 5, lineHeight: 18 },
  notificationMessage: { color: '#7251B5', fontSize: 12, marginTop: 7, fontWeight: '600' },
  notificationButton: { backgroundColor: '#7251B5', paddingHorizontal: 17, paddingVertical: 12, borderRadius: 9 },
  notificationButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' },
});
