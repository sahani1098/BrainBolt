import { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

export function useUserId() {
  const [userId, setUserId] = useState<string>('');

  useEffect(() => {
    let id = '';
    try {
      id = localStorage.getItem('brainbolt_userId') || '';
    } catch {}
    if (!id) {
      id = 'user_' + uuidv4().slice(0, 8);
      try { localStorage.setItem('brainbolt_userId', id); } catch {}
    }
    setUserId(id);
  }, []);

  const resetUser = () => {
    const id = 'user_' + uuidv4().slice(0, 8);
    try { localStorage.setItem('brainbolt_userId', id); } catch {}
    setUserId(id);
  };

  return { userId, resetUser };
}
