self.addEventListener('push', event => {
  const data = event.data.json();
  const options = {
    body: data.body,
    icon: '/icon.png', // Path to an icon
    badge: '/badge.png' // Path to a badge
  };

  if (!data.silent) {
    self.registration.showNotification(data.title, options);
  } else {
    console.log('Silent notification received');
  }
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  // Handle notification click actions here
});
