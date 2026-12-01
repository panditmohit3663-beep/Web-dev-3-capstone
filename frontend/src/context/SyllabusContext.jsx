import { createContext, useCallback, useContext, useState } from 'react';
import { apiRequest } from '../api/client';

const SyllabusContext = createContext(null);

export function SyllabusProvider({ children }) {
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [studentSummary, setStudentSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchSubjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/subjects');
      setSubjects(data.subjects || []);
      return data.subjects || [];
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStudentSummary = useCallback(async () => {
    try {
      const data = await apiRequest('/progress/summary');
      setStudentSummary(data);
      return data;
    } catch {
      return null;
    }
  }, []);

  const fetchTeachers = useCallback(async () => {
    try {
      const data = await apiRequest('/auth/teachers');
      setTeachers(data.teachers || []);
      return data.teachers || [];
    } catch {
      return [];
    }
  }, []);

  const fetchSubjectById = useCallback(async (id) => {
    const data = await apiRequest(`/subjects/${id}`);
    return data.subject;
  }, []);

  const createSubject = useCallback(async (payload) => {
    const data = await apiRequest('/subjects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setSubjects((prev) => [...prev, data.subject]);
    return data.subject;
  }, []);

  const updateSubject = useCallback(async (id, payload) => {
    const data = await apiRequest(`/subjects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    setSubjects((prev) => prev.map((s) => (s._id === id ? { ...s, ...data.subject } : s)));
    return data.subject;
  }, []);

  const deleteSubject = useCallback(async (id) => {
    await apiRequest(`/subjects/${id}`, { method: 'DELETE' });
    setSubjects((prev) => prev.filter((s) => s._id !== id));
  }, []);

  const addTopic = useCallback(async (payload) => {
    const data = await apiRequest('/topics', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.topic;
  }, []);

  const updateTopic = useCallback(async (topicId, payload) => {
    const data = await apiRequest(`/topics/${topicId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return data.topic;
  }, []);

  const deleteTopic = useCallback(async (topicId) => {
    await apiRequest(`/topics/${topicId}`, { method: 'DELETE' });
  }, []);

  const markTopicCovered = useCallback(async (topicId, payload) => {
    const data = await apiRequest(`/topics/${topicId}/cover`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return data.topic;
  }, []);

  const toggleTopicRevision = useCallback(async (topicId, payload = {}) => {
    const data = await apiRequest(`/progress/${topicId}/revise`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return data.progress;
  }, []);

  return (
    <SyllabusContext.Provider
      value={{
        subjects,
        teachers,
        studentSummary,
        loading,
        error,
        fetchSubjects,
        fetchStudentSummary,
        fetchTeachers,
        fetchSubjectById,
        createSubject,
        updateSubject,
        deleteSubject,
        addTopic,
        updateTopic,
        deleteTopic,
        markTopicCovered,
        toggleTopicRevision,
      }}
    >
      {children}
    </SyllabusContext.Provider>
  );
}

export function useSyllabus() {
  const ctx = useContext(SyllabusContext);
  if (!ctx) {
    throw new Error('useSyllabus must be used inside a SyllabusProvider');
  }
  return ctx;
}
