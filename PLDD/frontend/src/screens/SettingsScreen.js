import React, { useState, useEffect } from 'react';

import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  ActivityIndicator,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

const API = 'http://127.0.0.1:8000/api/users/me/';
const PASSWORD_API = 'http://127.0.0.1:8000/api/users/change-password/';

// THEME COLORS
const getColors = darkMode =>
  darkMode
    ? {
        background: '#171923',
        card: '#222633',
        input: '#292F3D',
        text: '#F3F4F6',
        secondary: '#A1A1B5',
        border: '#363D4D',
        primary: '#A78BFA',
        primaryDark: '#8B6CE0',
        primaryLight: '#302B45',
        successBg: '#19372D',
        successText: '#79D6A5',
        errorBg: '#40252D',
        errorText: '#FF9BA8',
        dangerBg: '#40252D',
        dangerText: '#FF9BA8',
        divider: '#363D4D',
        switchTrack: '#A78BFA',
        switchThumb: '#F3F4F6',
      }
    : {
        background: '#F8F7FC',
        card: '#FFFFFF',
        input: '#FCFAFD',
        text: '#29233A',
        secondary: '#817A8D',
        border: '#E9E3F0',
        primary: '#7046A5',
        primaryDark: '#593486',
        primaryLight: '#EEE7F7',
        successBg: '#E5F7EC',
        successText: '#237A45',
        errorBg: '#FCE9EC',
        errorText: '#D95365',
        dangerBg: '#FCE9EC',
        dangerText: '#D95365',
        divider: '#E9E3F0',
        switchTrack: '#B9A2E8',
        switchThumb: '#FFFFFF',
      };

// SECTION COMPONENT
const Section = ({ title, subtitle, children, colors }) => (
  <View
    style={[
      styles.card,
      {
        backgroundColor: colors.card,
        borderColor: colors.border,
      },
    ]}
  >
    <Text style={[styles.sectionTitle, { color: colors.text }]}>
      {title}
    </Text>

    {!!subtitle && (
      <Text
        style={[
          styles.sectionSubtitle,
          { color: colors.secondary },
        ]}
      >
        {subtitle}
      </Text>
    )}

    {children}
  </View>
);

// PREFERENCE ROW
const PreferenceRow = ({
  title,
  description,
  value,
  onChange,
  colors,
}) => (
  <View style={styles.preferenceRow}>
    <View style={styles.preferenceInfo}>
      <Text
        style={[
          styles.preferenceTitle,
          { color: colors.text },
        ]}
      >
        {title}
      </Text>

      <Text
        style={[
          styles.preferenceDescription,
          { color: colors.secondary },
        ]}
      >
        {description}
      </Text>
    </View>

    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{
        false: colors.border,
        true: colors.switchTrack,
      }}
      thumbColor={colors.switchThumb}
    />
  </View>
);

// REUSABLE PASSWORD FIELD
const Field = ({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  showPassword = false,
  onTogglePassword,
  colors,
}) => (
  <View style={styles.fieldContainer}>
    <Text
      style={[
        styles.fieldLabel,
        { color: colors.text },
      ]}
    >
      {label}
    </Text>

    <View
      style={[
        styles.passwordWrapper,
        {
          backgroundColor: colors.input,
          borderColor: colors.border,
        },
      ]}
    >
      <TextInput
        style={[
          styles.passwordInput,
          { color: colors.text },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.secondary}
        secureTextEntry={secureTextEntry && !showPassword}
        autoCapitalize="none"
        autoCorrect={false}
      />

      {secureTextEntry && (
        <TouchableOpacity
          style={styles.passwordToggle}
          onPress={onTogglePassword}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.passwordToggleText,
              { color: colors.primary },
            ]}
          >
            {showPassword ? 'Hide' : 'Show'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  </View>
);

export default function SettingsScreen({
  accessToken,
  userName,
  darkMode,
  setDarkMode,
  onLogout,
  onBack,
}) {
  const [profile, setProfile] = useState(null);
  const [displayName, setDisplayName] = useState(userName || '');
  const [email, setEmail] = useState('');

  const [editingName, setEditingName] = useState(false);
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [changingPassword, setChangingPassword] = useState(false);

  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('error');

  const colors = getColors(darkMode);
  const stylesForTheme = {
    backgroundColor: colors.background,
  };

  const showMessage = (text, type = 'error') => {
    setMessage(text);
    setMessageType(type);
  };

  // LOAD NOTIFICATION PREFERENCES
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const savedEmail = await AsyncStorage.getItem(
          'lifesync_email_notifications'
        );

        const savedPush = await AsyncStorage.getItem(
          'lifesync_push_notifications'
        );

        if (savedEmail !== null) {
          setEmailNotifications(savedEmail === 'true');
        }

        if (savedPush !== null) {
          setPushNotifications(savedPush === 'true');
        }
      } catch (error) {
        console.log('Settings loading error:', error);
      }
    };

    loadPreferences();
  }, []);

  // LOAD PROFILE
  const loadProfile = async () => {
    if (!accessToken) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(API, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setProfile(data);

        setDisplayName(
          data.display_name || data.username || userName || ''
        );

        setEmail(data.email || '');
      } else {
        showMessage('Could not load account information.');
      }
    } catch (error) {
      showMessage('Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [accessToken, userName]);

  // SAVE DISPLAY NAME
  const saveDisplayName = async () => {
    const trimmedName = displayName.trim();

    if (!trimmedName) {
      showMessage('Please enter a display name.');
      return;
    }

    if (trimmedName.length > 100) {
      showMessage('Display name must be 100 characters or fewer.');
      return;
    }

    setSavingName(true);
    setMessage('');

    try {
      const response = await fetch(API, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          display_name: trimmedName,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setProfile(data);
        setDisplayName(data.display_name);
        setEditingName(false);

        showMessage(
          'Display name updated successfully!',
          'success'
        );
      } else {
        showMessage(data.error || 'Could not update display name.');
      }
    } catch (error) {
      showMessage('Unable to connect to the server.');
    } finally {
      setSavingName(false);
    }
  };

  // CHANGE PASSWORD
  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      showMessage('Please fill in all password fields.');
      return;
    }

    if (newPassword !== confirmPassword) {
      showMessage('The new passwords do not match.');
      return;
    }

    if (newPassword.length < 8) {
      showMessage(
        'Your new password must contain at least 8 characters.'
      );
      return;
    }

    setChangingPassword(true);
    setMessage('');

    try {
      const response = await fetch(PASSWORD_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');

        setShowCurrentPassword(false);
        setShowNewPassword(false);
        setShowConfirmPassword(false);

        showMessage(
          data.message || 'Password changed successfully!',
          'success'
        );
      } else {
        const errorText =
          data.error ||
          (Array.isArray(data.errors)
            ? data.errors.join(' ')
            : '') ||
          'Could not change password.';

        showMessage(errorText);
      }
    } catch (error) {
      showMessage('Unable to connect to the server.');
    } finally {
      setChangingPassword(false);
    }
  };

  // CHANGE GLOBAL THEME
  const changeTheme = async value => {
    setDarkMode(value);

    try {
      await AsyncStorage.setItem(
        'lifesync_dark_mode',
        String(value)
      );
    } catch (error) {
      showMessage('Could not save appearance preference.');
    }
  };

  // EMAIL PREFERENCE
  const changeEmailNotifications = async value => {
    setEmailNotifications(value);

    try {
      await AsyncStorage.setItem(
        'lifesync_email_notifications',
        String(value)
      );
    } catch (error) {
      showMessage('Could not save notification preference.');
    }
  };

  // BROWSER NOTIFICATION PREFERENCE
  const changePushNotifications = async value => {
    setPushNotifications(value);

    try {
      await AsyncStorage.setItem(
        'lifesync_push_notifications',
        String(value)
      );
    } catch (error) {
      showMessage('Could not save notification preference.');
    }
  };

  return (
    <ScrollView
      style={[
        styles.page,
        stylesForTheme,
      ]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* BACK BUTTON */}
      <TouchableOpacity onPress={onBack}>
        <Text
          style={[
            styles.back,
            { color: colors.primary },
          ]}
        >
          ← Back to Dashboard
        </Text>
      </TouchableOpacity>

      {/* HEADER */}
      <Text
        style={[
          styles.heading,
          { color: colors.text },
        ]}
      >
        Settings
      </Text>

      <Text
        style={[
          styles.subtitle,
          { color: colors.secondary },
        ]}
      >
        Manage your account and personalize LifeSync.
      </Text>

      {/* MESSAGE */}
      {!!message && (
        <View
          style={[
            styles.messageBox,
            {
              backgroundColor:
                messageType === 'success'
                  ? colors.successBg
                  : colors.errorBg,
              borderColor:
                messageType === 'success'
                  ? colors.successText
                  : colors.errorText,
            },
          ]}
        >
          <Text
            style={{
              color:
                messageType === 'success'
                  ? colors.successText
                  : colors.errorText,
              fontWeight: '600',
              flex: 1,
              fontSize: 13,
            }}
          >
            {message}
          </Text>

          <TouchableOpacity onPress={() => setMessage('')}>
            <Text
              style={{
                color: colors.secondary,
                paddingHorizontal: 8,
                fontWeight: '700',
              }}
            >
              ✕
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* PROFILE */}
      <Section
        title="Profile"
        subtitle="Your account information"
        colors={colors}
      >
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <>
            <View
              style={[
                styles.avatar,
                { backgroundColor: colors.primary },
              ]}
            >
              <Text style={styles.avatarText}>
                {(displayName || 'U').charAt(0).toUpperCase()}
              </Text>
            </View>

            <Text
              style={[
                styles.profileName,
                { color: colors.text },
              ]}
            >
              {displayName || 'LifeSync User'}
            </Text>

            <Text
              style={[
                styles.profileEmail,
                { color: colors.secondary },
              ]}
            >
              {email || 'Email information unavailable'}
            </Text>

            <View
              style={[
                styles.infoBox,
                { backgroundColor: colors.input },
              ]}
            >
              <Text
                style={[
                  styles.infoLabel,
                  { color: colors.secondary },
                ]}
              >
                Login Username
              </Text>

              <Text
                style={[
                  styles.infoValue,
                  { color: colors.text },
                ]}
              >
                {profile?.username || 'Not available'}
              </Text>
            </View>

            <View
              style={[
                styles.rowDivider,
                { backgroundColor: colors.divider },
              ]}
            />

            <Text
              style={[
                styles.fieldLabel,
                { color: colors.text },
              ]}
            >
              Display Name
            </Text>

            {editingName ? (
              <>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.input,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="Enter your display name"
                  placeholderTextColor={colors.secondary}
                  maxLength={100}
                />

                <View style={styles.buttonRow}>
                  <TouchableOpacity
                    style={[
                      styles.primaryButton,
                      { backgroundColor: colors.primary },
                    ]}
                    onPress={saveDisplayName}
                    disabled={savingName}
                  >
                    {savingName ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.primaryButtonText}>
                        Save Name
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.cancelButton,
                      {
                        backgroundColor: colors.input,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => {
                      setDisplayName(
                        profile?.display_name ||
                          profile?.username ||
                          ''
                      );
                      setEditingName(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.cancelButtonText,
                        { color: colors.text },
                      ]}
                    >
                      Cancel
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  { backgroundColor: colors.primary },
                ]}
                onPress={() => {
                  setMessage('');
                  setEditingName(true);
                }}
              >
                <Text style={styles.primaryButtonText}>
                  Edit Display Name
                </Text>
              </TouchableOpacity>
            )}

            <Text
              style={[
                styles.helperText,
                { color: colors.secondary },
              ]}
            >
              Your display name appears on your LifeSync dashboard.
              Your login username and email will not change.
            </Text>
          </>
        )}
      </Section>

      {/* APPEARANCE */}
      <Section
        title="Appearance"
        subtitle="Personalize how LifeSync looks"
        colors={colors}
      >
        <PreferenceRow
          title="Dark mode"
          description="Apply dark appearance across LifeSync"
          value={darkMode}
          onChange={changeTheme}
          colors={colors}
        />
      </Section>

      {/* NOTIFICATIONS */}
      <Section
        title="Notifications"
        subtitle="Your notification preferences"
        colors={colors}
      >
        <PreferenceRow
          title="Email notifications"
          description="Your preferred email notification setting"
          value={emailNotifications}
          onChange={changeEmailNotifications}
          colors={colors}
        />

        <View
          style={[
            styles.rowDivider,
            { backgroundColor: colors.divider },
          ]}
        />

        <PreferenceRow
          title="Browser notifications"
          description="Your preferred browser notification setting"
          value={pushNotifications}
          onChange={changePushNotifications}
          colors={colors}
        />

        <Text
          style={[
            styles.helperText,
            { color: colors.secondary },
          ]}
        >
          These are saved preferences only. They do not yet
          enable or disable notification delivery from the backend.
        </Text>
      </Section>

      {/* SECURITY */}
      <Section
        title="Security"
        subtitle="Change your account password"
        colors={colors}
      >
        <Field
          label="Current Password"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          placeholder="Enter current password"
          secureTextEntry
          showPassword={showCurrentPassword}
          onTogglePassword={() =>
            setShowCurrentPassword(!showCurrentPassword)
          }
          colors={colors}
        />

        <Field
          label="New Password"
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="Enter new password"
          secureTextEntry
          showPassword={showNewPassword}
          onTogglePassword={() =>
            setShowNewPassword(!showNewPassword)
          }
          colors={colors}
        />

        <Field
          label="Confirm New Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Re-enter new password"
          secureTextEntry
          showPassword={showConfirmPassword}
          onTogglePassword={() =>
            setShowConfirmPassword(!showConfirmPassword)
          }
          colors={colors}
        />

        <Text
          style={[
            styles.helperText,
            { color: colors.secondary },
          ]}
        >
          Use a strong password that you haven't used elsewhere.
          Your current password is required to make this change.
        </Text>

        <TouchableOpacity
          style={[
            styles.primaryButton,
            { backgroundColor: colors.primary },
            changingPassword && styles.disabledButton,
          ]}
          onPress={handleChangePassword}
          disabled={changingPassword}
        >
          {changingPassword ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>
              Change Password
            </Text>
          )}
        </TouchableOpacity>

        <View
          style={[
            styles.rowDivider,
            { backgroundColor: colors.divider },
          ]}
        />

        <Text
          style={[
            styles.preferenceTitle,
            { color: colors.text },
          ]}
        >
          Login Session
        </Text>

        <Text
          style={[
            styles.preferenceDescription,
            { color: colors.secondary },
          ]}
        >
          Sign out when you finish using LifeSync on this device.
        </Text>

        <TouchableOpacity
          style={[
            styles.logoutButton,
            {
              backgroundColor: colors.dangerBg,
              borderColor: colors.dangerText,
            },
          ]}
          onPress={onLogout}
        >
          <Text
            style={[
              styles.logoutText,
              { color: colors.dangerText },
            ]}
          >
            Log Out
          </Text>
        </TouchableOpacity>
      </Section>

      {/* ABOUT */}
      <Section
        title="About LifeSync"
        subtitle="Your Personal Digital Life Dashboard"
        colors={colors}
      >
        <View
          style={[
            styles.aboutLogo,
            { backgroundColor: colors.primaryLight },
          ]}
        >
          <Text
            style={[
              styles.aboutLogoText,
              { color: colors.primary },
            ]}
          >
            ✦ LifeSync
          </Text>
        </View>

        <Text
          style={[
            styles.aboutDescription,
            { color: colors.secondary },
          ]}
        >
          LifeSync brings your tasks, goals, expenses, study
          sessions, notes, events and reminders together
          in one organized workspace.
        </Text>

        <View
          style={[
            styles.rowDivider,
            { backgroundColor: colors.divider },
          ]}
        />

        <View style={styles.aboutRow}>
          <Text
            style={[
              styles.preferenceTitle,
              { color: colors.text },
            ]}
          >
            Application
          </Text>

          <Text
            style={[
              styles.preferenceDescription,
              { color: colors.secondary },
            ]}
          >
            LifeSync
          </Text>
        </View>

        <View style={styles.aboutRow}>
          <Text
            style={[
              styles.preferenceTitle,
              { color: colors.text },
            ]}
          >
            Version
          </Text>

          <Text
            style={[
              styles.preferenceDescription,
              { color: colors.secondary },
            ]}
          >
            1.0
          </Text>
        </View>
      </Section>

      {/* FOOTER */}
      <Text
        style={[
          styles.footer,
          { color: colors.secondary },
        ]}
      >
        Made with care. Stay organized with LifeSync. ✦
      </Text>
    </ScrollView>
  );
}

// STYLES
const styles = StyleSheet.create({
  page: {
    flex: 1,
  },

  content: {
    padding: 22,
    paddingBottom: 55,
    maxWidth: 950,
    width: '100%',
    alignSelf: 'center',
  },

  back: {
    fontWeight: '700',
    marginBottom: 22,
    fontSize: 13,
  },

  heading: {
    fontSize: 30,
    fontWeight: '800',
  },

  subtitle: {
    marginTop: 7,
    marginBottom: 25,
    fontSize: 13,
  },

  card: {
    padding: 22,
    borderRadius: 18,
    marginBottom: 18,
    borderWidth: 1,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
  },

  sectionSubtitle: {
    fontSize: 13,
    marginTop: 5,
    marginBottom: 20,
  },

  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 12,
  },

  avatarText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
  },

  profileName: {
    textAlign: 'center',
    fontSize: 19,
    fontWeight: '800',
  },

  profileEmail: {
    textAlign: 'center',
    marginTop: 5,
    marginBottom: 20,
    fontSize: 13,
  },

  infoBox: {
    padding: 14,
    borderRadius: 11,
  },

  infoLabel: {
    fontSize: 12,
  },

  infoValue: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 5,
  },

  fieldContainer: {
    marginBottom: 15,
  },

  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },

  input: {
    borderWidth: 1,
    borderRadius: 11,
    padding: 13,
    fontSize: 14,
    marginBottom: 12,
    outlineStyle: 'none',
  },

  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 11,
    paddingRight: 12,
  },

  passwordInput: {
    flex: 1,
    padding: 13,
    fontSize: 14,
    outlineStyle: 'none',
  },

  passwordToggle: {
    paddingHorizontal: 10,
    paddingVertical: 10,
  },

  passwordToggleText: {
    fontWeight: '800',
    fontSize: 13,
  },

  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 5,
  },

  primaryButton: {
    padding: 14,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },

  cancelButton: {
    padding: 14,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    borderWidth: 1,
  },

  cancelButtonText: {
    fontWeight: '700',
  },

  disabledButton: {
    opacity: 0.65,
  },

  helperText: {
    fontSize: 12,
    lineHeight: 19,
    marginTop: 14,
  },

  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 15,
    paddingVertical: 10,
  },

  preferenceInfo: {
    flex: 1,
  },

  preferenceTitle: {
    fontSize: 14,
    fontWeight: '700',
  },

  preferenceDescription: {
    fontSize: 12,
    marginTop: 5,
    lineHeight: 18,
  },

  rowDivider: {
    height: 1,
    marginVertical: 12,
  },

  logoutButton: {
    padding: 14,
    borderRadius: 11,
    alignItems: 'center',
    marginTop: 20,
    borderWidth: 1,
  },

  logoutText: {
    fontWeight: '800',
    fontSize: 13,
  },

  aboutLogo: {
    padding: 18,
    borderRadius: 13,
    alignItems: 'center',
  },

  aboutLogoText: {
    fontSize: 23,
    fontWeight: '800',
  },

  aboutDescription: {
    lineHeight: 22,
    fontSize: 13,
    marginTop: 15,
    marginBottom: 10,
  },

  aboutRow: {
    paddingVertical: 8,
  },

  footer: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 10,
  },

  messageBox: {
    padding: 13,
    borderRadius: 11,
    marginBottom: 15,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
});