import { Router, Request, Response, NextFunction } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import agentManager from '../modules/agent-manager';
import { AppError, ErrorCode, ApiResponse, Agent } from '../types';
import logger from '../utils/logger';

const router = Router();

/**
 * Validation middleware
 */
const validate = (req: Request, res: Response, next: NextFunction): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Validation failed',
        details: errors.array(),
      },
    } as ApiResponse);
    return;
  }
  next();
};

/**
 * POST /agents - Create a new voice agent
 */
router.post(
  '/',
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('name').isLength({ max: 100 }).withMessage('Name must be 100 characters or less'),
    body('description').optional().isLength({ max: 500 }),
    body('voiceConfig.provider').optional().isIn(['elevenlabs', 'openai', 'google', 'aws', 'mock']),
    body('sttConfig.provider').optional().isIn(['openai', 'google', 'aws', 'deepgram', 'mock']),
    body('webhookUrl').optional().isURL(),
  ],
  validate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const agent = agentManager.createAgent(req.body);
      
      logger.info('Agent created via API', { agentId: agent.id });
      
      res.status(201).json({
        success: true,
        data: agent,
      } as ApiResponse<Agent>);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /agents - List all agents
 */
router.get(
  '/',
  [
    query('status').optional().isIn(['active', 'inactive', 'draft']),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { status, page = 1, limit = 20 } = req.query;
      
      const result = agentManager.listAgents({
        status: status as string,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
      });

      res.json({
        success: true,
        data: result.agents,
        meta: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total: result.total,
        },
      } as ApiResponse<Agent[]>);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /agents/:id - Get agent by ID
 */
router.get(
  '/:id',
  [param('id').notEmpty().withMessage('Agent ID is required')],
  validate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const agent = agentManager.getAgent(req.params.id);
      
      res.json({
        success: true,
        data: agent,
      } as ApiResponse<Agent>);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PUT /agents/:id - Update agent
 */
router.put(
  '/:id',
  [
    param('id').notEmpty(),
    body('name').optional().isLength({ max: 100 }),
    body('description').optional().isLength({ max: 500 }),
    body('status').optional().isIn(['active', 'inactive', 'draft']),
    body('voiceConfig.provider').optional().isIn(['elevenlabs', 'openai', 'google', 'aws', 'mock']),
    body('sttConfig.provider').optional().isIn(['openai', 'google', 'aws', 'deepgram', 'mock']),
    body('webhookUrl').optional().isURL(),
  ],
  validate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const agent = agentManager.updateAgent(req.params.id, req.body);
      
      logger.info('Agent updated via API', { agentId: agent.id });
      
      res.json({
        success: true,
        data: agent,
      } as ApiResponse<Agent>);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /agents/:id - Delete agent
 */
router.delete(
  '/:id',
  [param('id').notEmpty()],
  validate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      agentManager.deleteAgent(req.params.id);
      
      logger.info('Agent deleted via API', { agentId: req.params.id });
      
      res.json({
        success: true,
        data: { message: 'Agent deleted successfully' },
      } as ApiResponse);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /agents/:id/activate - Activate agent
 */
router.post(
  '/:id/activate',
  [param('id').notEmpty()],
  validate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const agent = agentManager.activateAgent(req.params.id);
      
      res.json({
        success: true,
        data: agent,
      } as ApiResponse<Agent>);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /agents/:id/deactivate - Deactivate agent
 */
router.post(
  '/:id/deactivate',
  [param('id').notEmpty()],
  validate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const agent = agentManager.deactivateAgent(req.params.id);
      
      res.json({
        success: true,
        data: agent,
      } as ApiResponse<Agent>);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /agents/:id/stats - Get agent statistics
 */
router.get(
  '/:id/stats',
  [param('id').notEmpty()],
  validate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const stats = agentManager.getAgentStats(req.params.id);
      
      res.json({
        success: true,
        data: stats,
      } as ApiResponse);
    } catch (error) {
      next(error);
    }
  }
);

export default router;
