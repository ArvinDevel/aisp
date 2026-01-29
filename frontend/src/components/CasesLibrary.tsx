import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface MedicalCase {
  id: string;
  title: string;
  description: string;
  specialty: string;
  difficulty_level: number;
  learning_objectives: string[];
  patient_info: {
    name: string;
    age: number;
    gender: string;
    chief_complaint: string;
  };
  created_at: string;
}

interface CasesLibraryProps {
  onCaseSelect?: (caseId: string) => void;
}

export const CasesLibrary: React.FC<CasesLibraryProps> = ({ onCaseSelect }) => {
  const [cases, setCases] = useState<MedicalCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    specialty: '',
    difficulty: ''
  });

  useEffect(() => {
    fetchCases();
  }, []);

  const fetchCases = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:3001/api/v1/cases', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setCases(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch cases:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCases = cases.filter(case_ => {
    const matchesSpecialty = !filter.specialty || case_.specialty === filter.specialty;
    const matchesDifficulty = !filter.difficulty || case_.difficulty_level.toString() === filter.difficulty;
    return matchesSpecialty && matchesDifficulty;
  });

  const specialties = [...new Set(cases.map(c => c.specialty))];
  const difficulties = [...new Set(cases.map(c => c.difficulty_level))].sort();

  const getDifficultyColor = (level: number) => {
    switch(level) {
      case 1: return 'bg-green-100 text-green-800';
      case 2: return 'bg-yellow-100 text-yellow-800';
      case 3: return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getDifficultyText = (level: number) => {
    switch(level) {
      case 1: return '初级';
      case 2: return '中级';
      case 3: return '高级';
      default: return '未知';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">加载病例库中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-6 sm:p-6 lg:p-8">
            <div className="border-b border-gray-200 pb-4 mb-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                📚 病例库
              </h1>
              <p className="text-gray-600">
                选择适合的医学病例进行训练
              </p>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  专业
                </label>
                <select
                  value={filter.specialty}
                  onChange={(e) => setFilter({ ...filter, specialty: e.target.value })}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >
                  <option value="">全部专业</option>
                  {specialties.map(specialty => (
                    <option key={specialty} value={specialty}>{specialty}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  难度
                </label>
                <select
                  value={filter.difficulty}
                  onChange={(e) => setFilter({ ...filter, difficulty: e.target.value })}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >
                  <option value="">全部难度</option>
                  {difficulties.map(level => (
                    <option key={level} value={level.toString()}>
                      {getDifficultyText(level)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Cases Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCases.map((case_) => (
                <div
                  key={case_.id}
                  className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => onCaseSelect(case_.id)}
                >
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-lg font-medium text-gray-900">
                      {case_.title}
                    </h3>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getDifficultyColor(case_.difficulty_level)}`}>
                      {getDifficultyText(case_.difficulty_level)}
                    </span>
                  </div>
                  
                  <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                    {case_.description}
                  </p>
                  
                  <div className="space-y-2">
                    <div className="flex items-center text-sm">
                      <span className="font-medium text-gray-700">专科：</span>
                      <span className="ml-2 text-gray-600">{case_.specialty}</span>
                    </div>
                    
                    <div className="flex items-center text-sm">
                      <span className="font-medium text-gray-700">患者：</span>
                      <span className="ml-2 text-gray-600">
                        {case_.patient_info.name}, {case_.patient_info.age}岁
                      </span>
                    </div>
                    
                    <div className="flex items-center text-sm">
                      <span className="font-medium text-gray-700">主诉：</span>
                      <span className="ml-2 text-gray-600">{case_.patient_info.chief_complaint}</span>
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <div className="text-sm text-gray-500">
                      学习目标：{case_.learning_objectives.length}个
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredCases.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-500 text-lg">
                  {cases.length === 0 ? '暂无可用病例' : '没有符合条件的病例'}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};