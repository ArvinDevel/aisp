import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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

interface CaseDetailsProps {}

export const CaseDetails: React.FC<CaseDetailsProps> = () => {
  const { caseId } = useParams<{ caseId: string }>();
  const navigate = useNavigate();
  const [case_, setCase] = useState<MedicalCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingSession, setStartingSession] = useState(false);

  useEffect(() => {
    if (caseId) {
      fetchCaseDetails();
    }
  }, [caseId]);

  const fetchCaseDetails = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:3001/api/v1/cases/${caseId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setCase(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch case details:', error);
    } finally {
      setLoading(false);
    }
  };

  const startTrainingSession = async () => {
    if (!case_) return;
    
    setStartingSession(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post('http://localhost:3001/api/v1/training/sessions', 
        { variantId: case_.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        navigate(`/training/${response.data.data.session.id}`);
      }
    } catch (error) {
      console.error('Failed to start training session:', error);
      alert('开始训练会话失败，请重试');
    } finally {
      setStartingSession(false);
    }
  };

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
        <div className="text-lg">加载病例详情中...</div>
      </div>
    );
  }

  if (!case_) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">病例不存在</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-6 sm:p-6 lg:p-8">
            {/* Header */}
            <div className="border-b border-gray-200 pb-4 mb-6">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 mb-2">
                    📋 {case_.title}
                  </h1>
                  <div className="flex items-center space-x-4">
                    <span className={`px-3 py-1 text-xs font-medium rounded-full ${getDifficultyColor(case_.difficulty_level)}`}>
                      {getDifficultyText(case_.difficulty_level)}
                    </span>
                    <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                      {case_.specialty}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/cases')}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ← 返回病例库
                </button>
              </div>
            </div>

            {/* Case Description */}
            <div className="mb-8">
              <h2 className="text-lg font-medium text-gray-900 mb-3">病例描述</h2>
              <p className="text-gray-600 leading-relaxed">
                {case_.description}
              </p>
            </div>

            {/* Patient Information */}
            <div className="mb-8">
              <h2 className="text-lg font-medium text-gray-900 mb-3">患者信息</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-medium text-gray-900 mb-2">基本信息</h3>
                  <div className="space-y-2">
                    <div className="flex">
                      <span className="font-medium text-gray-700 w-16">姓名：</span>
                      <span className="text-gray-600">{case_.patient_info.name}</span>
                    </div>
                    <div className="flex">
                      <span className="font-medium text-gray-700 w-16">年龄：</span>
                      <span className="text-gray-600">{case_.patient_info.age}岁</span>
                    </div>
                    <div className="flex">
                      <span className="font-medium text-gray-700 w-16">性别：</span>
                      <span className="text-gray-600">{case_.patient_info.gender === 'male' ? '男' : '女'}</span>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-medium text-gray-900 mb-2">病情信息</h3>
                  <div className="space-y-2">
                    <div>
                      <span className="font-medium text-gray-700">主诉：</span>
                      <div className="mt-2 p-3 bg-white rounded border border-gray-200">
                        <p className="text-gray-800">{case_.patient_info.chief_complaint}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Learning Objectives */}
            <div className="mb-8">
              <h2 className="text-lg font-medium text-gray-900 mb-3">学习目标</h2>
              <div className="space-y-3">
                {case_.learning_objectives.map((objective, index) => (
                  <div key={index} className="flex items-start">
                    <span className="flex-shrink-0 w-6 h-6 bg-indigo-100 text-indigo-800 rounded-full flex items-center justify-center text-sm font-medium mr-3">
                      {index + 1}
                    </span>
                    <span className="text-gray-700">{objective}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-center pt-6 border-t border-gray-200">
              <button
                onClick={startTrainingSession}
                disabled={startingSession}
                className="w-full md:w-auto px-8 py-3 bg-indigo-600 border border-transparent rounded-md shadow-sm text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed"
              >
                {startingSession ? '正在创建训练会话...' : '🚀 开始训练'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};