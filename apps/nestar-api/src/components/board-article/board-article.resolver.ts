import { Resolver } from '@nestjs/graphql';
import { BoardArticleService } from './board-article.service.js';

@Resolver()
export class BoardArticleResolver {

        constructor(private readonly boardArticleService: BoardArticleService) { }
    
}
