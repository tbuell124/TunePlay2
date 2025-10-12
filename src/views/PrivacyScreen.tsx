import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Markdown from 'react-native-markdown-display';
import { useTranslation } from 'react-i18next';
import { privacyPolicyMarkdown } from '../constants/privacyPolicy';
import { palette } from '../theme';

export type PrivacyScreenProps = {
  visible: boolean;
  onClose: () => void;
};

const PrivacyScreen: React.FC<PrivacyScreenProps> = ({ visible, onClose }) => {
  const { t } = useTranslation();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} testID="privacy-screen">
          <View style={styles.header}>
            <Text style={styles.title}>{t('privacy.title')}</Text>
            <Pressable onPress={onClose} accessibilityRole="button" testID="privacy-close">
              <Text style={styles.closeText}>{t('privacy.acknowledge')}</Text>
            </Pressable>
          </View>
          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            <Markdown style={markdownStyles}>{privacyPolicyMarkdown}</Markdown>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: '#000000AA',
    justifyContent: 'flex-end'
  },
  sheet: {
    backgroundColor: palette.overlay,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
    maxHeight: '85%'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700'
  },
  closeText: {
    color: palette.locked,
    fontWeight: '600'
  },
  body: {
    flexGrow: 1
  },
  bodyContent: {
    paddingBottom: 24
  }
});

const markdownStyles = StyleSheet.create({
  body: {
    color: '#E2ECFF',
    fontSize: 15,
    lineHeight: 22
  },
  heading1: {
    color: '#FFFFFF',
    fontSize: 24,
    marginBottom: 12
  },
  heading2: {
    color: '#FFFFFF',
    fontSize: 18,
    marginTop: 16,
    marginBottom: 8
  },
  listItem: {
    color: '#E2ECFF'
  }
});

export default PrivacyScreen;
