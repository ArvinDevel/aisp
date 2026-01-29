import { Server, Socket } from 'socket.io';
import { DefaultEventsMap } from 'socket.io/dist/typed-events';
import logger from '../../utils/logger';
import { TrainingService } from '../../services/trainingService';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  sessionId?: string;
}

interface ClientMessage {
  sessionId: string;
  message: string;
  message_type?: string;
}

const trainingService = new TrainingService();

export const setupWebSocket = (
  io: Server<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, any>
) => {
  // Authentication middleware
  io.use((socket: AuthenticatedSocket, next) => {
    const token = socket.handshake.auth.token;
    const sessionId = socket.handshake.query.sessionId as string;

    // Validate token
    if (!token) {
      return next(new Error('Authentication failed'));
    }

    // TODO: Validate session exists and belongs to user

    socket.userId = 'user-' + Math.random().toString(36).substr(2, 9);
    socket.sessionId = sessionId;

    next();
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    logger.info(`WebSocket client connected: ${socket.id} (Session: ${socket.sessionId})`);

    // Join session room
    if (socket.sessionId) {
      socket.join(`session:${socket.sessionId}`);
      logger.info(`Socket ${socket.id} joined room: session:${socket.sessionId}`);
      
      // Send initial session data to client
      trainingService.getSession(socket.sessionId).then(session => {
        if (session) {
          socket.emit('session_ready', {
            type: 'session_ready',
            payload: {
              session_id: session.id,
              variant: session.variant,
              soap_stage: session.soap_stage,
              turn_count: session.turn_count,
              patient_info: session.patient_info,
            },
          });
        }
      });
    }

    // Handle message from client
    socket.on('send_message', async (data: ClientMessage) => {
      try {
        logger.info(`Message received from ${socket.id} (Session: ${data.sessionId}):`, data);

        // Process message through training service
        const result = await trainingService.processMessage(
          data.sessionId,
          {
            session_id: data.sessionId,
            role: 'student',
            content: data.message,
            message_type: data.message_type || 'question',
          }
        );

        // Send response to client via WebSocket
        socket.emit('message', {
          type: 'message',
          payload: {
            id: `msg-${Date.now()}`,
            role: 'patient',
            content: result.response,
            timestamp: new Date().toISOString(),
            scores: result.updated_scores,
            soap_stage: result.soap_stage,
            should_end: result.should_end,
          },
        });

        // Emit individual score updates
        if (result.updated_scores) {
          for (const [dimension, data] of Object.entries(result.updated_scores)) {
            socket.emit('score_update', {
              type: 'score_update',
              payload: {
                dimension,
                raw_score: data.raw_score,
                weighted_score: data.weighted_score,
                previous_total: data.previous_total,
                current_total: data.current_total,
                feedback_message: data.feedback_message || '',
                timestamp: new Date().toISOString(),
              },
            });
          }
        }

        // Emit complete session update
        socket.emit('session_update', {
          type: 'session_update',
          payload: {
            session_id: data.sessionId,
            soap_stage: result.soap_stage,
            turn_count: result.turn_count,
            messages: result.messages,
            scores: result.updated_scores,
          },
        });

        // Notify all clients in the session
        io.to(`session:${data.sessionId}`).emit('message_update', {
          type: 'message_update',
          payload: {
            session_id: data.sessionId,
            new_message: {
              id: `msg-${Date.now()}`,
              role: 'student',
              content: data.message,
              timestamp: new Date().toISOString(),
            },
          },
        });

        // Handle session completion
        if (result.should_end) {
          socket.emit('session_complete', {
            type: 'session_complete',
            payload: {
              final_scores: result.updated_scores,
              final_feedback: result.feedback,
              summary: '训练会话已完成',
            },
          });

          io.to(`session:${data.sessionId}`).emit('session_complete', {
            type: 'session_complete',
            payload: {
              session_id: data.sessionId,
              final_scores: result.updated_scores,
              final_feedback: result.feedback,
              summary: '训练会话已完成',
            },
          });
        }
      } catch (error) {
        logger.error('Error processing WebSocket message:', error);
        socket.emit('error', {
          type: 'error',
          payload: {
            message: '处理消息时出错',
            error: error instanceof Error ? error.message : String(error),
          },
        });
      }
    });

    // Handle join session
    socket.on('join_session', (data: { sessionId: string }) => {
      if (data.sessionId) {
        socket.sessionId = data.sessionId;
        socket.join(`session:${data.sessionId}`);
        logger.info(`Socket ${socket.id} joined session: ${data.sessionId}`);

        // Send current session state
        trainingService.getSession(data.sessionId).then(session => {
          if (session) {
            socket.emit('session_joined', {
              type: 'session_joined',
              payload: {
                session_id: session.id,
                variant: session.variant,
                soap_stage: session.soap_stage,
                turn_count: session.turn_count,
                messages: session.messages || [],
              },
            });
          }
        });
      }
    });

    // Handle end session
    socket.on('end_session', async (data: { sessionId: string }) => {
      try {
        logger.info(`Session ending: ${data.sessionId} (Socket: ${socket.id})`);

        // Update session status
        await trainingService.endSession(data.sessionId);

        // Notify all clients in session
        io.to(`session:${data.sessionId}`).emit('session_ended', {
          type: 'session_ended',
          payload: {
            session_id: data.sessionId,
            timestamp: new Date().toISOString(),
            reason: 'User ended session',
          },
        });

        socket.emit('session_ended', {
          type: 'session_ended',
          payload: {
            session_id: data.sessionId,
            timestamp: new Date().toISOString(),
          },
        });

        logger.info(`Session ${data.sessionId} ended successfully`);
      } catch (error) {
        logger.error('Error ending session:', error);
        socket.emit('error', {
          type: 'error',
          payload: {
            message: '结束会话时出错',
            error: error instanceof Error ? error.message : String(error),
          },
        });
      }
    });

    // Handle disconnect
    socket.on('disconnect', (reason) => {
      logger.info(`WebSocket client disconnected: ${socket.id}, reason: ${reason}`);
      if (socket.sessionId) {
        socket.leave(`session:${socket.sessionId}`);
      }
    });

    // Handle errors
    socket.on('error', (error) => {
      logger.error(`WebSocket error on ${socket.id}:`, error);
    });
  });

  logger.info('WebSocket server initialized');
};
