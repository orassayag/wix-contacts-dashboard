import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { ConfigError, loadWixConfig, readPlaceholders } from '../src/config.js';
import { MESSAGES, toUserFacingError } from '../src/errors.js';
import { createWixClient, createWixContactsService } from '../src/wix.js';
import { readWixError } from '../src/wixErrorShape.js';

const SEARCH_TIMEOUT_MS = 15_000;
const SEARCH_POLL_MS = 1_000;

class CheckFailure extends Error {}

function expectEqual(actual: unknown, expected: unknown, what: string): void {
  if (actual !== expected) {
    throw new CheckFailure(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

async function expectRefusal(action: () => Promise<unknown>, expectedMessage: string, what: string): Promise<string> {
  try {
    await action();
  } catch (error) {
    const { status, code } = readWixError(error);
    const message = toUserFacingError(error).message;
    if (message !== expectedMessage) {
      throw new CheckFailure(`${what}: expected "${expectedMessage}", got "${message}" (Wix ${status}, ${code})`);
    }
    return `Wix ${status}, ${code}`;
  }
  throw new CheckFailure(`${what}: Wix accepted it instead of refusing`);
}

async function main(): Promise<void> {
  const placeholders = readPlaceholders(fileURLToPath(new URL('../.env.example', import.meta.url)));
  const client = createWixClient(loadWixConfig(process.env, placeholders));
  const service = createWixContactsService(client);
  const proved: string[] = [];
  const createdIds: string[] = [];
  const stamp = Date.now();
  const surname = `Dash${stamp}`;
  const email = `check+${stamp}@example.com`;
  const secondEmail = `check-second+${stamp}@example.com`;

  try {
    const created = await client.contactsV5.createContact({
      name: { first: 'Check', last: surname },
      email: { email },
      phone: { phone: `+1 555 ${String(stamp).slice(-7, -4)} ${String(stamp).slice(-4)}` },
      additionalEmails: [{ email: secondEmail }],
    });
    const contactId = created._id ?? '';
    createdIds.push(contactId);
    proved.push('add a contact (with a second email in the extra list)');

    const deadline = Date.now() + SEARCH_TIMEOUT_MS;
    let foundBySurname = false;
    while (!foundBySurname && Date.now() < deadline) {
      const page = await service.list({ search: surname, limit: 10 });
      foundBySurname = page.items.some((item) => item.id === contactId);
      if (!foundBySurname) {
        await sleep(SEARCH_POLL_MS);
      }
    }
    if (!foundBySurname) {
      throw new CheckFailure(`search by surname did not find the contact within ${SEARCH_TIMEOUT_MS / 1000}s`);
    }
    proved.push('find it by surname');

    const firstRevision = created.revision ?? '';
    const firstEdit = await service.update(contactId, firstRevision, { firstName: 'Check', lastName: `${surname}A` });
    const secondEdit = await service.update(contactId, firstEdit.revision, { firstName: 'Check', lastName: `${surname}B` });
    expectEqual(secondEdit.lastName, `${surname}B`, 'surname after two edits');
    proved.push('edit only the surname twice in a row, each with the revision the last edit returned');

    const afterEdits = await client.contactsV5.getContact(contactId);
    expectEqual(afterEdits.name?.first, 'Check', 'first name after surname edits');
    expectEqual(afterEdits.email?.email, email, 'main email after surname edits');
    expectEqual(afterEdits.additionalEmails?.[0]?.email, secondEmail, 'second email after surname edits');
    proved.push('first name, main email and second email are unchanged');

    const staleCode = await expectRefusal(
      () => service.update(contactId, firstRevision, { firstName: 'Check', lastName: `${surname}Stale` }),
      MESSAGES.staleRevision,
      'out-of-date edit',
    );
    proved.push(`out-of-date edit gets "reload it and save again" (${staleCode})`);

    const clearedPhone = await service.update(contactId, secondEdit.revision, { phone: '' });
    expectEqual(clearedPhone.phone, '', 'phone after emptying it');
    const afterClear = await client.contactsV5.getContact(contactId);
    expectEqual(afterClear.email?.email, email, 'main email after emptying the phone');
    expectEqual(afterClear.name?.last, `${surname}B`, 'surname after emptying the phone');
    proved.push('emptying the phone removes it and leaves everything else');

    const duplicateCode = await expectRefusal(
      async () => {
        const duplicate = await service.create({ firstName: 'Check', lastName: `${surname}Dup`, email });
        createdIds.push(duplicate.id);
      },
      MESSAGES.duplicateEmail,
      'duplicate email',
    );
    proved.push(`duplicate email gets "${MESSAGES.duplicateEmail}" (${duplicateCode})`);

    await service.remove(contactId);
    createdIds.splice(createdIds.indexOf(contactId), 1);
    const goneCode = await expectRefusal(() => service.get(contactId), MESSAGES.notFound, 'deleted contact');
    proved.push(`delete it; reading it again gets "no longer exists" (${goneCode})`);

    console.log('PASS');
    for (const line of proved) {
      console.log(`  ✓ ${line}`);
    }
  } catch (error) {
    console.log('FAIL');
    for (const line of proved) {
      console.log(`  ✓ ${line}`);
    }
    if (error instanceof CheckFailure) {
      console.log(`  ✗ ${error.message}`);
    } else {
      const { status, code } = readWixError(error);
      console.log(`  ✗ ${toUserFacingError(error).message} (Wix ${status ?? 'no answer'}, ${code ?? 'no code'})`);
    }
    process.exitCode = 1;
  } finally {
    for (const id of createdIds) {
      await service.remove(id).catch((error: unknown) => {
        console.log(`  ! could not remove test contact ${id}: ${toUserFacingError(error).message}`);
      });
    }
  }
}

try {
  await main();
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}
