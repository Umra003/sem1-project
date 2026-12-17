
const API_URL = 'http://127.0.0.1:8000';

// Your public VAPID key
const VAPID_PUBLIC_KEY =
  'BMVOlR5A4uavTFzGSQEDiVXCFt5eyoVFRXNps6T2gzTVK-QY0W1XqprlWAJ3CFqG2Ii7bOKRaJDJZYFsjFLAH2Q';


function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);

  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = atob(base64);

  return Uint8Array.from(
    [...rawData].map((character) => character.charCodeAt(0))
  );
}


// Register the browser for push notifications
export async function enablePushNotifications(accessToken) {
  try {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !('PushManager' in window) ||
      !('Notification' in window)
    ) {
      return {
        success: false,
        message: 'Your browser does not support push notifications.',
      };
    }

    if (!window.isSecureContext) {
      return {
        success: false,
        message: 'Push notifications require HTTPS or localhost.',
      };
    }

    const permission = await Notification.requestPermission();

    if (permission !== 'granted') {
      return {
        success: false,
        message: 'Notification permission was not granted.',
      };
    }

    const registration = await navigator.serviceWorker.register('/sw.js');

    await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          VAPID_PUBLIC_KEY
        ),
      });
    }

    const subscriptionData = subscription.toJSON();

    const response = await fetch(
      `${API_URL}/api/users/push-subscriptions/`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          endpoint: subscription.endpoint,
          subscription_info: subscriptionData,
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();

      throw new Error(
        JSON.stringify(errorData)
      );
    }

    return {
      success: true,
      message: 'Browser notifications enabled successfully!',
    };
  } catch (error) {
    console.error('Push notification error:', error);

    return {
      success: false,
      message: error.message || 'Could not enable notifications.',
    };
  }
}


// Register an already-authorized browser without asking again.
// Useful when a user refreshes or restores their session.
export async function syncExistingPushSubscription(accessToken) {
  try {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !('PushManager' in window) ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }

    const registration = await navigator.serviceWorker.register('/sw.js');

    await navigator.serviceWorker.ready;

    const subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      return;
    }

    const response = await fetch(
      `${API_URL}/api/users/push-subscriptions/`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          endpoint: subscription.endpoint,
          subscription_info: subscription.toJSON(),
        }),
      }
    );

    if (!response.ok) {
      console.error('Could not sync existing push subscription.');
    }
  } catch (error) {
    console.error('Push subscription sync error:', error);
  }
}
