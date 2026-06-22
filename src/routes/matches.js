import {Router} from 'express';
import {db} from '../db/db.js';
import {matches} from '../db/schema.js';
import {createMatchSchema} from '../validation/matches.js';
import {getMatchStatus} from '../utils/matche-status.js';
import {listMatchesQuerySchema} from '../validation/matches.js';
import {desc} from 'drizzle-orm';

const matchRouter = Router();

const MAX_LIMIT = 100;
matchRouter.get('/', async (req, res) => {
const parsed = listMatchesQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid query parameters',
      details: parsed.error.flatten(),
    });
  }
  const limit = Math.min(parsed.data.limit ?? 10, MAX_LIMIT);
try{
    const data = await db.select().from(matches).orderBy(desc((matches.createdAt))).limit(limit);
res.json({data})
}catch(e){
res.status(500).json({
error: 'Failed to fetch matches',
details: String(e), })
}
} );
    
matchRouter.post('/', async (req, res) => {
  const parsed = createMatchSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid payload',
      details: parsed.error.flatten(),
    });
  }

  const {startTime, endTime, homeScore, awayScore, ...matchData} = parsed.data;

  try {
    const [event] = await db.insert(matches).values({
      ...matchData,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      homeScore: homeScore ?? 0,
      awayScore: awayScore ?? 0,
      status: getMatchStatus(startTime, endTime),
    }).returning();

if(res.app.locals.broadcastMatchCreated){
      res.app.locals.broadcastMatchCreated(event);
    }

    return res.status(201).json({data: event});
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to create match',
      details: String(error),
    });
  }
});
export default matchRouter;