import { useParams, useNavigate } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import axios from 'axios';

interface Message {
  id: string;
  content: string;
  sender: string;
  message_type: string;
  created_at: string;
}

interface ScoreDimension {
  dimension: string;
  score: number;
  feedback?: string;
}

interface Session {
  id: string;
  status: string;
  soap_stage: string;
  turn_count: number;
  variant: {
    title: string;
    patient_info: any;
  };
}

export const TrainingPage: React.FC = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [scores, setScores] = useState<ScoreDimension[]>([]);
  const [isTraining, setIsTraining] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    // Initialize WebSocket connection
    const newSocket = io('http://localhost:3001', {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      console.log('✅ Connected to backend WebSocket');
      setWsConnected(true);
      newSocket.emit('join_session', { sessionId });
    });

    newSocket.on('disconnect', () => {
      console.log('❌ Disconnected from backend WebSocket');
      setWsConnected(false);
    });

    newSocket.on('message', (data: any) => {
      setMessages(prev => [...prev, data]);
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    });

    newSocket.on('score_update', (data: any) => {
      setScores(prev => [...prev, data]);
      setIsTraining(true);
    });

    newSocket.on('session_complete', (data: any) => {
      alert('训练完成！最终评分: ' + JSON.stringify(data.final_scores));
      navigate('/dashboard');
    });

    newSocket.on('error', (error: any) => {
      console.error('WebSocket Error:', error);
      alert('连接错误: ' + error.message);
    });

    setSocket(newSocket);

    // Load session data
    const loadSession = async () => {
      try {
        const response = await axios.get(`http://localhost:3001/api/v1/training/sessions/${sessionId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (response.data.success) {
          setSession(response.data.data.session);
          setMessages(response.data.data.messages || []);
        }
      } catch (error) {
        console.error('Failed to load session:', error);
        alert('加载会话失败');
      }
    };

    loadSession();

    return () => {
      newSocket.disconnect();
    };
  }, [sessionId, navigate]);

  const handleSendMessage = () => {
    if (!inputMessage.trim() || !socket) return;

    const messageData = {
      sessionId,
      message: inputMessage,
    };

    socket.emit('send_message', messageData);
    setInputMessage('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleEndSession = () => {
    if (socket && confirm('确定要结束当前训练会话吗？')) {
      socket.emit('end_session', { sessionId });
    }
  };

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">加载中...</div>
      </div>
    );
  }

  const getSoapStageBadge = (stage: string) => {
    const styles: Record<string, { bg: string; text: string; label: string }> = {
      'S': { bg: 'bg-blue-100 text-blue-800', label: '病史采集 (S)' },
      'O': { bg: 'bg-yellow-100 text-yellow-800', label: '辅助检查 (O)' },
      'A': { bg: 'bg-green-100 text-green-800', label: '诊断分析 (A)' },
      'P': { bg: 'bg-purple-100 text-purple-800', label: '处置计划 (P)' },
    };
    const style = styles[stage] || styles['S'];
    return <span className={`px-3 py-1 text-xs font-medium rounded-full ${style.bg}`}>{style.label}</span>;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="bg-white shadow rounded-lg mb-6">
          <div className="px-4 py-4 sm:p-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                  {session.variant.title}
                </h1>
                <div className="flex items-center space-x-3">
                  {getSoapStageBadge(session.soap_stage)}
                  <span className="text-sm text-gray-500">
                    第 {session.turn_count} 轮对话
                  </span>
                  {wsConnected && (
                    <span className="px-3 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                      ✅ 已连接
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={handleEndSession}
                className="px-4 py-2 bg-red-600 border border-transparent rounded-md shadow-sm text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                结束会话
              </button>
            </div>
          </div>
        </div>

        {/* Patient Info */}
        <div className="bg-white shadow rounded-lg mb-6">
          <div className="px-4 py-4 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-3">患者信息</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm font-medium text-gray-500">姓名</p>
                <p className="text-sm text-gray-900">{session.variant.patient_info.name}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm font-medium text-gray-500">年龄</p>
                <p className="text-sm text-gray-900">{session.variant.patient_info.age}岁</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm font-medium text-gray-500">主诉</p>
                <p className="text-sm text-gray-900">{session.variant.patient_info.chief_complaint}</p>
              </div>
            </div>
          </div>
        </div>

        {/* SOAP Guide */}
        <div className="bg-white shadow rounded-lg mb-6">
          <div className="px-4 py-4 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-3">📋 SOAP流程指导</h2>
            <div className="flex space-x-4">
              <div className="flex items-center space-x-2 p-2 rounded bg-gray-50">
                <span className="w-6 h-6 flex items-center justify-center bg-blue-100 text-blue-800 rounded-full text-sm font-medium">S</span>
                <div>
                  <p className="text-sm font-medium text-gray-900">病史采集</p>
                  <p className="text-xs text-gray-500">采集现病史、既往史</p>
                </div>
              </div>
              <div className="flex items-center space-x-2 p-2 rounded bg-gray-50">
                <span className="w-6 h-6 flex items-center justify-center bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">O</span>
                <div>
                  <p className="text-sm font-medium text-gray-900">辅助检查</p>
                  <p className="text-xs text-gray-500">询问检查项目</p>
                </div>
              </div>
              <div className="flex items-center space-x-2 p-2 rounded bg-gray-50">
                <span className="w-6 h-6 flex items-center justify-center bg-green-100 text-green-800 rounded-full text-sm font-medium">A</span>
                <div>
                  <p className="text-sm font-medium text-gray-900">诊断分析</p>
                  <p className="text-xs text-gray-500">综合分析做出诊断</p>
                </div>
              </div>
              <div className="flex items-center space-x-2 p-2 rounded bg-gray-50">
                <span className="w-6 h-6 flex items-center justify-center bg-purple-100 text-purple-800 rounded-full text-sm font-medium">P</span>
                <div>
                  <p className="text-sm font-medium text-gray-900">处置计划</p>
                  <p className="text-xs text-gray-500">制定治疗方案</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="bg-white shadow rounded-lg mb-6">
          <div className="px-4 py-4 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-3">💬 对话记录</h2>
            <div className="h-96 flex flex-col bg-gray-50 rounded-lg p-4 mb-4 overflow-y-auto">
              <div className="flex-1 space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${
                      message.sender === 'student' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        message.sender === 'student'
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-200 text-gray-900'
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                      <p className="text-xs mt-1 text-gray-500">
                        {message.created_at}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Score Display */}
            {Object.keys(scores).length > 0 && (
              <div className="border-t border-gray-200 pt-4">
                <h4 className="text-lg font-medium text-gray-900 mb-4">评分</h4>
                <div className="grid grid-cols-2 gap-4">
                  {Object.entries(scores).map(([dimension, score]) => (
                    <div key={dimension} className="flex justify-between">
                      <span className="text-sm font-medium text-gray-700">{dimension}</span>
                      <span className="text-sm text-gray-900">{score}/100</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Input Area */}
        <div className="bg-white shadow rounded-lg px-4 py-4 sm:p-6">
          <div className="flex space-x-2">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleSendMessage();
                }
              }}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="输入您的问题或检查请求..."
            />
            <button
              onClick={handleSendMessage}
              disabled={!inputMessage.trim()}
              className="px-6 py-2 bg-indigo-600 border border-transparent rounded-md shadow-sm text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400"
            >
              发送
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
