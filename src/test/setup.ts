import '@testing-library/jest-dom';
import React from 'react';
import { afterEach, vi } from 'vitest';

// Clean up mocks after each test
afterEach(() => {
  vi.clearAllMocks();
});

// Mock firebase/app
vi.mock('firebase/app', () => ({
  initializeApp: vi.fn(() => ({})),
}));

const mockUser = {
  uid: 'mock-test-uid-123',
  email: 'test@example.com',
  displayName: 'Eco Test User',
  emailVerified: true,
  isAnonymous: false,
  tenantId: null,
  providerData: [],
};

// Mock firebase/auth
vi.mock('firebase/auth', () => {
  return {
    getAuth: vi.fn(() => ({
      currentUser: mockUser,
    })),
    setPersistence: vi.fn(() => Promise.resolve()),
    browserLocalPersistence: 'browserLocalPersistence',
    signInWithRedirect: vi.fn(() => Promise.resolve()),
    getRedirectResult: vi.fn(() => Promise.resolve({ user: mockUser })),
    GoogleAuthProvider: class {
      setCustomParameters = vi.fn();
    },
    signInWithEmailAndPassword: vi.fn(() => Promise.resolve({ user: mockUser })),
    createUserWithEmailAndPassword: vi.fn(() => Promise.resolve({ user: mockUser })),
    signOut: vi.fn(() => Promise.resolve()),
    sendEmailVerification: vi.fn(() => Promise.resolve()),
    sendPasswordResetEmail: vi.fn(() => Promise.resolve()),
    onAuthStateChanged: vi.fn((auth, cb) => {
      // execute with our mock user
      cb(mockUser);
      return vi.fn(); // return unsubscribe fn
    }),
  };
});

// Mock firebase/firestore
vi.mock('firebase/firestore', () => {
  const mockSnapshot = {
    exists: () => true,
    data: () => ({
      name: 'Eco Test User',
      email: 'test@example.com',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb',
      bio: 'Eco Warrior ready to save the planet!',
      ecoLevel: 3,
      badge: 'Econut',
      points: 450,
      level: 3,
      streak: 5,
      savedEmissions: 120,
      rank: 4,
      badges: ['Forest Ranger', 'Carbon Ninja'],
    }),
  };
  return {
    getFirestore: vi.fn(() => ({})),
    doc: vi.fn(() => ({ id: 'mock-doc-123' })),
    getDoc: vi.fn(() => Promise.resolve(mockSnapshot)),
    setDoc: vi.fn(() => Promise.resolve()),
    collection: vi.fn(() => ({})),
    query: vi.fn(() => ({})),
    getDocs: vi.fn(() => Promise.resolve({
      docs: [
        {
          id: 'test-doc-id',
          data: () => ({
            id: 'test-doc-id',
            title: 'Daily Challenge Mock',
            rewardPoints: 50,
            completed: false,
            type: 'transport',
          }),
        }
      ],
    })),
    onSnapshot: vi.fn((q, cb) => {
      const mockDocs = [
        {
          id: 'snap-doc-id',
          data: () => ({
            id: 'snap-doc-id',
            title: 'Eco Quiz Refactor',
            completed: false,
          }),
        }
      ];
      // Immediately invoke callback with mock documents matching firestore query snapshot api
      cb({
        docs: mockDocs,
        forEach: (fn: any) => mockDocs.forEach(fn),
      });
      return vi.fn(); // unsubscribe
    }),
    increment: vi.fn((val) => val),
    arrayUnion: vi.fn(() => []),
    getDocFromServer: vi.fn(() => Promise.resolve(mockSnapshot)),
  };
});

// Mock motion/react to prevent Web Animation layout errors in jsdom
vi.mock('motion/react', () => {
  const mockComponent = (tag: string) => {
    return React.forwardRef(({ children, className, id, style, onClick, type, disabled, placeholder, value, onChange, 'aria-label': ariaLabel, role }: any, ref: any) => {
      return React.createElement(tag, {
        ref,
        className,
        id,
        style,
        onClick,
        type,
        disabled,
        placeholder,
        value,
        onChange,
        'aria-label': ariaLabel,
        role,
      }, children);
    });
  };

  return {
    motion: {
      div: mockComponent('div'),
      span: mockComponent('span'),
      button: mockComponent('button'),
      section: mockComponent('section'),
      p: mockComponent('p'),
      img: mockComponent('img'),
      h1: mockComponent('h1'),
      h2: mockComponent('h2'),
      h3: mockComponent('h3'),
      form: mockComponent('form'),
      ul: mockComponent('ul'),
      li: mockComponent('li'),
      nav: mockComponent('nav'),
      aside: mockComponent('aside'),
    },
    AnimatePresence: ({ children }: any) => React.createElement(React.Fragment, {}, children),
    LayoutGroup: ({ children }: any) => React.createElement(React.Fragment, {}, children),
  };
});
