import { PaginateQueryDto } from "src/prisma/dto/paginate.dto";

interface IFindAll extends PaginateQueryDto {
    filters: Prisma.FranchiseRequestWhereInput;
    sort_by: string;
}