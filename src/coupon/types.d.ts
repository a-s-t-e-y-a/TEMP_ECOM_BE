import { PaginateQueryDto } from 'src/prisma/dto/paginate.dto';
import { IWithTransactionClient } from 'src/prisma/prisma.service';
interface IFindAll extends PaginateQueryDto {
  filters?: Prisma.CouponWhereInput;
  sort_by?: string;
}
interface IValidCoupon extends IWithTransactionClient {
  coupon_id?: string;
  coupon_code?: string;
  order_value: number;
  user_id?: string;
}

interface IFindAllAvailableCoupon extends IFindAll {}
interface IFindCouponByCode {
  coupon_code: string;
}
