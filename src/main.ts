import { ImportFindings } from "./application/useCases/importFindings.js";
import { ListFindings } from "./application/useCases/listFindings.js";
import { InMemoryFindingRepository } from "./infrastructure/repositories/inMemoryFindingRepository.js";
import { createHttpServer } from "./interfaces/http/httpServer.js";

const repository = new InMemoryFindingRepository();

const server = createHttpServer({
  importFindings: new ImportFindings(repository),
  listFindings: new ListFindings(repository)
});

const port = Number(process.env.PORT ?? 3000);

server.listen(port, () => {
  console.log(`Finding Analyzer listening on http://localhost:${port}`);
});
