import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService {
  public readonly admin: SupabaseClient;

  constructor() {
    this.admin = createClient(
      process.env.SUPABASE_URL || 'http://localhost:54321',
      process.env.SUPABASE_SERVICE_ROLE_KEY || 'dev-service-role-key',
      { auth: { persistSession: false } }
    );
  }
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly supabase: SupabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const authHeader: string | undefined = req.headers['authorization'];
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing Bearer token (AUTH-02)');
    }

    const token = authHeader.slice(7);
    const { data, error } = await this.supabase.admin.auth.getUser(token);
    if (error || !data.user) {
      throw new UnauthorizedException('Invalid or expired session (AUTH-02)');
    }

    const { data: userRow } = await this.supabase.admin
      .from('users')
      .select('id, role, status')
      .eq('id', data.user.id)
      .single();

    if (!userRow || userRow.status !== 'active') {
      throw new ForbiddenException('Account is not active');
    }

    req.user = userRow;
    return true;
  }
}

@Injectable()
export class StaffGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    if (!req.user || !['moderator', 'admin'].includes(req.user.role)) {
      throw new ForbiddenException('Moderator or Admin role required (ADMIN-01)');
    }
    return true;
  }
}
