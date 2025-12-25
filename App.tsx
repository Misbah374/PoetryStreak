/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import {StyleSheet, ScrollView, View, Text, TextInput, Button, Alert} from 'react-native';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const wordsList = ['dream', 'courage', 'childhood', 'letter', 'rain', 'promise', 'loneliness', 
  'solitude', 'pen', 'hope', 'sky', 'river', 'love', 'freedom', 'light', 'journey', 'peace', 
  'fire', 'coffee', 'ocean', 'forest', 'mountain', 'shadow', 'memory', 'time', 'leaf', 'fear', 
  'laughter', 'silence', 'star', 'mercy', 'guilt', 'wisdom', 'friendship', 'truth', 'desire', 
  'faith', 'joy', 'sorrow', 'wind', 'nature', 'heart', 'night', 'day', 'vision', 'strength', 
  'beauty', 'grace'];

function App() {
  const [wordOfTheDay, setWordOfTheDay] = React.useState<string>('');
  const [poemText, setPoemText] = React.useState<string>('');
  const [streakCount, setStreakCount] = React.useState<number>(0);
  const [isSubmittedToday, setIsSubmittedToday] = React.useState<boolean>(false);
  const [lastSubmissionDate, setLastSubmissionDate] = React.useState<string | null>(null);

  const today = new Date().toISOString().split('T')[0];

  const wordCount = poemText.trim().split(/\s+/).filter(w => w.length > 0).length;

  const pickNewWord = (): string => {
    const randomIndex = Math.floor(Math.random() * wordsList.length);
    return wordsList[randomIndex];
  };

  // All work of useEffect hooks combined into one
  React.useEffect(() => {
    const loadData = async () => {
      try {
        const today = new Date().toISOString().split('T')[0];
        // Load poem
        const savedPoem = await AsyncStorage.getItem('poemText');
        if (savedPoem) setPoemText(savedPoem);
        // Load streak
        const savedStreak = await AsyncStorage.getItem('streakCount');
        if (savedStreak) setStreakCount(parseInt(savedStreak, 10));
        // Load last submission date
        const savedDate = await AsyncStorage.getItem('lastSubmissionDate');
        if (savedDate) setLastSubmissionDate(savedDate);
        // Load if submitted today
        const submittedToday = await AsyncStorage.getItem('isSubmittedToday');
        if (submittedToday === 'true' && savedDate === today) {
          setIsSubmittedToday(true);
        } else {
          setIsSubmittedToday(false);
        }

        // Load word of the day
        const savedWord = await AsyncStorage.getItem('wordOfTheDay');
        const savedWordDate = await AsyncStorage.getItem('wordOfTheDayDate');
        if (savedWord && savedWordDate === today) {
          setWordOfTheDay(savedWord);
        } else {
          const newWord = pickNewWord();
          setWordOfTheDay(newWord);
          await AsyncStorage.setItem('wordOfTheDay', newWord);
          await AsyncStorage.setItem('wordOfTheDayDate', today);
        }
        // Reset streak if last submission was before yesterday
        if (savedDate && savedDate < new Date(Date.now() - 86400000).toISOString().split('T')[0]) {
          setStreakCount(0);
          setIsSubmittedToday(false);
        }
      } catch (error) {
        console.log('Error loading data from storage:', error);
      }
    };
    loadData();
  }, []);

  const isPoemAcceptable = (): { acceptable: boolean; reason: string } => {
    const rawWords = poemText
      .trim()
      .split(/\s+/)
      .filter(w => w.length > 0);
    const cleanedWords: string[] = [];
    for (let rawWord of rawWords) {
      const cleaned = rawWord
        .toLowerCase()
        .replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '');
      // Must contain at least one letter
      if (!/[a-z]/i.test(cleaned)) {
        return {
          acceptable: false,
          reason: `The word '${rawWord}' is not meaningful. Words must contain at least one letter.`,
        };
      }
      cleanedWords.push(cleaned);
    }
    const totalWords = cleanedWords.length;
    // Frequency check
    const frequencyMap: Record<string, number> = {};
    let maxWord = '';
    let maxFrequency = 0;
    for (let word of cleanedWords) {
      frequencyMap[word] = (frequencyMap[word] || 0) + 1;
      if (frequencyMap[word] > maxFrequency) {
        maxFrequency = frequencyMap[word];
        maxWord = word;
      }
    }

    if (maxFrequency / totalWords > 0.2) {
      return {
        acceptable: false,
        reason: `The word '${maxWord}' is repeated too often. Try using more variety.`,
      };
    }

    return { acceptable: true, reason: '' };
  };

  const handleSubmit = async () => {
    if (wordCount < 100) {
      Alert.alert('Please write at least 100 words to submit.');
      return;
    }

    const validation = isPoemAcceptable();
    if (!validation.acceptable) {
      Alert.alert('Poem not acceptable',validation.reason);
      return;
    }

    const newStreak = isSubmittedToday ? streakCount : streakCount + 1;
    setStreakCount(newStreak);
    setIsSubmittedToday(true);
    setLastSubmissionDate(today);

    await AsyncStorage.setItem('poemText', poemText);
    await AsyncStorage.setItem('streakCount', newStreak.toString());
    await AsyncStorage.setItem('lastSubmissionDate', today);
    await AsyncStorage.setItem('isSubmittedToday', 'true');
    Alert.alert('Poem submitted for today!');
  };

  return (
    <ScrollView style={styles.container}>
      <View>
        <Text style={styles.title}>Word: {wordOfTheDay}</Text>
        <Text style={styles.title}>Streak: {streakCount}</Text>
        <TextInput
          placeholder="Write your poem here..."
          value={poemText}
          onChangeText={setPoemText}
          multiline
          editable={!isSubmittedToday}
          style={styles.input}
        />
        <Text style={styles.title}>Words: {wordCount}</Text>
        <Button title={isSubmittedToday ? 'Submitted' : 'Submit'} 
          onPress={handleSubmit} 
          disabled={isSubmittedToday}/>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 60,
    fontSize: 24,
    backgroundColor: '#e0e0e0ff',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    marginVertical: 10,
    padding: 10,
    minHeight: 120,
    textAlignVertical: 'top',
  },
});

export default App;
