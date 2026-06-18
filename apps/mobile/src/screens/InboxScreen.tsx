import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../components/customer/Text';
import { Avatar } from '../components/customer/Avatar';
import { Shell } from '../components/customer/Shell';
import { C } from '../components/customer/tokens';
import { Icon } from '../components/Icon';

const CHATS = [
  { id: 'c1', name: 'Mr John', preview: "I'm 5 minutes away from the pickup point.", time: '12:02pm', unread: 2, online: true },
  { id: 'c2', name: 'RoutePulse Support', preview: 'Your refund of $18.50 has been processed.', time: '9:15am', unread: 0, online: false },
  { id: 'c3', name: 'David A.', preview: 'Package delivered. Thank you for using us!', time: 'Yesterday', unread: 0, online: true },
  { id: 'c4', name: 'Grace O.', preview: 'Running 10 mins late — heavy traffic on Third Mainland.', time: 'Mon', unread: 0, online: true },
];

export function InboxScreen() {
  const [query, setQuery] = useState('');

  const filtered = CHATS.filter(
    (c) => query === '' || c.name.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <Shell activeTab="inbox">
      {/* Title */}
      <View style={styles.header}>
        <Text style={styles.title}>Inbox</Text>
      </View>

      {/* Search */}
      <View style={styles.searchBar}>
        <Icon name="search" size={18} color={C.muted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search messages"
          placeholderTextColor={C.muted}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      {/* Chat list */}
      <View style={styles.list}>
        {filtered.map((chat, i) => (
          <Pressable
            key={chat.id}
            style={[styles.chatRow, i < filtered.length - 1 && styles.chatBorder]}
            accessibilityRole="button"
            accessibilityLabel={`Chat with ${chat.name}`}
          >
            <View style={styles.avatarWrap}>
              <Avatar name={chat.name} size={48} />
              {chat.online && <View style={styles.onlineDot} />}
            </View>
            <View style={styles.chatBody}>
              <View style={styles.chatTop}>
                <Text style={styles.chatName}>{chat.name}</Text>
                <Text style={styles.chatTime}>{chat.time}</Text>
              </View>
              <View style={styles.chatBottom}>
                <Text
                  style={[styles.chatPreview, chat.unread > 0 && styles.chatPreviewUnread]}
                  numberOfLines={1}
                >
                  {chat.preview}
                </Text>
                {chat.unread > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{chat.unread}</Text>
                  </View>
                )}
              </View>
            </View>
          </Pressable>
        ))}
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 0 },
  title: { fontSize: 22, fontWeight: '700', color: C.ink },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.card,
    borderRadius: 30,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: C.ink },
  list: { marginTop: 8 },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  chatBorder: { borderBottomWidth: 1, borderBottomColor: C.line },
  avatarWrap: { position: 'relative' },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: C.green,
    borderWidth: 2,
    borderColor: C.white,
  },
  chatBody: { flex: 1 },
  chatTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chatName: { fontSize: 14.5, fontWeight: '700', color: C.ink },
  chatTime: { fontSize: 11.5, color: C.muted },
  chatBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 },
  chatPreview: { flex: 1, fontSize: 13, color: C.sub, marginRight: 8 },
  chatPreviewUnread: { color: C.ink, fontWeight: '600' },
  badge: {
    minWidth: 19,
    height: 19,
    borderRadius: 19,
    backgroundColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  badgeText: { color: C.white, fontSize: 11, fontWeight: '700' },
});
