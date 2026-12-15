
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
} from 'react-native';

export default function WelcomeScreen({ onLogin, onRegister }) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#F8F7FC' }}>
      <View style={{ padding: 30 }}>

        <Text style={{
          fontSize: 28,
          fontWeight: 'bold',
          color: '#7046A5'
        }}>
          ✦ LifeSync
        </Text>

        <Text style={{
          fontSize: 38,
          fontWeight: 'bold',
          color: '#29233A',
          marginTop: 45
        }}>
          Make space for what matters.
        </Text>

        <Text style={{
          fontSize: 16,
          color: '#817A8D',
          marginTop: 15,
          lineHeight: 25
        }}>
          One place to organize your tasks, track your
          studies, manage expenses and achieve your goals.
        </Text>

        <TouchableOpacity
          onPress={onRegister}
          style={{
            backgroundColor: '#7046A5',
            padding: 16,
            borderRadius: 12,
            marginTop: 30,
            alignItems: 'center'
          }}
        >
          <Text style={{ color: 'white', fontWeight: 'bold' }}>
            Get Started
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onLogin}
          style={{
            borderWidth: 1,
            borderColor: '#7046A5',
            padding: 16,
            borderRadius: 12,
            marginTop: 14,
            alignItems: 'center'
          }}
        >
          <Text style={{ color: '#7046A5', fontWeight: 'bold' }}>
            Log In
          </Text>
        </TouchableOpacity>

      </View>
    </ScrollView>
  );
}
