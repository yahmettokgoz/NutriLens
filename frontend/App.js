import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { View } from 'react-native';
import LoginScreen from './screens/LoginScreen';
import SignUpScreen from './screens/SignUpScreen';
import DashboardScreen from './screens/DashboardScreen';
import CameraScreen from './screens/CameraScreen';
import SettingsScreen from './screens/SettingsScreen';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('Login');
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const navigation = {
    navigate: (screenName) => setCurrentScreen(screenName),
    login: () => {
      setIsLoggedIn(true);
      setCurrentScreen('Dashboard');
    },
  };

  return (
    <View style={{ flex: 1 }}>
      {currentScreen === 'Login' && <LoginScreen navigation={navigation} />}
      {currentScreen === 'SignUp' && <SignUpScreen navigation={navigation} />}
      {currentScreen === 'Dashboard' && <DashboardScreen navigation={navigation} />}
      {currentScreen === 'Camera' && <CameraScreen navigation={navigation} />}
      {currentScreen === 'Settings' && <SettingsScreen navigation={navigation} />}
      <StatusBar style="dark" />
    </View>
  );
}
