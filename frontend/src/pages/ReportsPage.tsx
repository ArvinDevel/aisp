import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface ComprehensiveReport {
  executive_summary: {
    total_students: number;
    active_sessions_today: number;
    total_training_hours_this_month: number;
    system_uptime: string;
    last_updated: string;
  };
  student_performance: {
    average_completion_rate: string;
    average_final_score: string;
    improvement_trend: string;
    top_performers: Array<{
      name: string;
      score: number;
      sessions_completed: number;
    }>;
    skill_distribution: {
      history_taking: { average: string; excellent_students: number };
      clinical_reasoning: { average: string; excellent_students: number };
      communication: { average: string; excellent_students: number };
      diagnostic_accuracy: { average: string; excellent_students: number };
      treatment_planning: { average: string; excellent_students: number };
    };
    case_analytics: {
      most_practiced_cases: Array<{
        case_id: string;
        title: string;
        practice_count: number;
        average_score: number;
      }>;
      difficulty_distribution: {
        beginner: { practice_sessions: number; average_score: number };
        intermediate: { practice_sessions: number; average_score: number };
        advanced: { practice_sessions: number; average_score: number };
      };
      specialty_performance: {
        [key: string]: { total_sessions: number; average_score: number; completion_rate: string };
      };
    };
    learning_effectiveness: {
      knowledge_retention: {
        pre_training_assessment: string;
        post_training_assessment: string;
        improvement: string;
        retention_rate: string;
      };
      skill_development: {
        clinical_skills_progression: {
          history_taking: string;
          physical_examination: string;
          diagnostic_reasoning: string;
          treatment_planning: string;
        };
        communication_improvement: string;
        clinical_confidence_increase: string;
      };
    };
    system_utilization: {
      peak_concurrent_users: number;
      average_session_duration: string;
      system_load_average: string;
      ai_response_time_average: string;
      student_satisfaction: string;
    };
    recommendations: string[];
    quality_metrics: {
      ai_accuracy_score: string;
      system_reliability: string;
      user_engagement: string;
      content_quality: string;
    };
  };
}

export const ReportsPage: React.FC = () => {
  const [report, setReport] = useState<ComprehensiveReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchComprehensiveReport();
  }, []);

  const fetchComprehensiveReport = async () => {
    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      
      if (!token) {
        setError('请先登录查看报告');
        setLoading(false);
        return;
      }

      const response = await axios.get('http://localhost:3001/api/v1/reports/comprehensive', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setReport(response.data.data);
      } else {
        setError(response.data.message || '获取报告失败');
      }
    } catch (error) {
      console.error('Failed to fetch comprehensive report:', error);
      setError('获取报告时发生错误');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">加载报告中...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">报告获取失败</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.href = '/dashboard'}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            返回主页
          </button>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">无报告数据</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">📊 综合报告</h1>
          <p className="mt-2 text-gray-600">查看系统整体学习数据和表现分析</p>
        </div>

        {/* Executive Summary */}
        <div className="bg-white overflow-hidden shadow rounded-lg mb-8">
          <div className="px-4 py-6 sm:p-6 lg:p-8">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              📈 系统概览
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-indigo-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-indigo-800">总学生数</h3>
                <p className="text-2xl font-bold text-indigo-900">{report.executive_summary.total_students}</p>
              </div>
              
              <div className="bg-green-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-green-800">今日活跃</h3>
                <p className="text-2xl font-bold text-green-900">{report.executive_summary.active_sessions_today}</p>
              </div>
              
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-blue-800">本月训练时长</h3>
                <p className="text-2xl font-bold text-blue-900">{report.executive_summary.total_training_hours_this_month}小时</p>
              </div>
              
              <div className="bg-yellow-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-yellow-800">系统正常运行时间</h3>
                <p className="text-2xl font-bold text-yellow-900">{report.executive_summary.system_uptime}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Student Performance */}
        <div className="bg-white overflow-hidden shadow rounded-lg mb-8">
          <div className="px-4 py-6 sm:p-6 lg:p-8">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              🎯 学生表现
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-800">平均完成率</h3>
                <p className="text-xl font-bold text-gray-900">{report.student_performance.average_completion_rate}</p>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-800">平均最终分数</h3>
                <p className="text-xl font-bold text-gray-900">{report.student_performance.average_final_score}</p>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-800">提升趋势</h3>
                <p className="text-xl font-bold text-green-600">{report.student_performance.improvement_trend}</p>
              </div>
            </div>

            {/* Top Performers */}
            <div className="mt-6">
              <h3 className="text-md font-medium text-gray-900 mb-4">优秀学生</h3>
              <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
                <table className="min-w-full divide-y divide-gray-300">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">学生姓名</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">最高分数</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">完成训练</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {report.student_performance.top_performers.map((performer, index) => (
                      <tr key={index}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {performer.name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {performer.score.toFixed(1)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {performer.sessions_completed}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Back to Dashboard */}
        <div className="mt-8 text-center">
          <button
            onClick={() => window.location.href = '/dashboard'}
            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-indigo-600 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            ← 返回主页
          </button>
        </div>
      </div>
    </div>
  );
};