import { index, route } from '@react-router/dev/routes';
import type { RouteConfig } from '@react-router/dev/routes';

export default [
  index('./routes/index.tsx'),
  route('room', './routes/room.tsx'),
] satisfies RouteConfig;
