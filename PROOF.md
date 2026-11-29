# PROOF.md

Every on-chain claim Booth makes, with the transaction that proves it.
Network: QoreChain testnet `qorechain-diana`, EVM chain id 9800.
Explorer: https://explore.qore.network (tx route `/tx/<Cosmos hash>`). **It opens
on Mainnet: switch it to Testnet, top right, before following these links.**
EVM rows link the Cosmos hash of the wrapping transaction; the explorer cannot
look up a `0x` EVM hash. The Tx hash column still shows the EVM hash.

Rule: a line goes in here the moment the transaction lands. Nothing in this file
is written ahead of a real, confirmed transaction. No placeholders, no examples.

**Read the gas column carefully.** It is what the receipt reported — what was
**charged**, which is not always what executed. On the **EVM lane** this chain
charges `max(real gas, gasLimit / 2)`: a 50%-of-limit floor. Native-lane
receipts have no such floor and are real execution gas. Both are measured in
"Gas: what is actually consumed" below.

| # | What it proves | Tx hash | Gas (as the receipt reported it) | Explorer |
|---|---|---|---|---|
| 1 | *(superseded by Election.sol)* relayer funded trustee 1 (3.000000 QOR) so the trustee can register its own keys *(native)* | `5158F37D1C…4AD5DFB4` | gas 202,423 | [explorer](https://explore.qore.network/tx/5158F37D1C88C7201000CAA699F641329A0BC1C3B1397EAB1E1F6D414AD5DFB4) |
| 2 | *(superseded by Election.sol)* relayer funded trustee 2 (3.000000 QOR) so the trustee can register its own keys *(native)* | `A22D1C6469…FE9F7DC9` | gas 202,423 | [explorer](https://explore.qore.network/tx/A22D1C646947B0B48C6FAE98A11ABB3689607F20B7653D4A4A15B21EFE9F7DC9) |
| 3 | *(superseded by Election.sol)* relayer funded trustee 3 (3.000000 QOR) so the trustee can register its own keys *(native)* | `E3146F8C9B…020D5B4B` | gas 202,423 | [explorer](https://explore.qore.network/tx/E3146F8C9B295E3FDD1A3401A5D660E352AF5312D362927550533AD9020D5B4B) |
| 4 | *(superseded by Election.sol)* trustee 1 ML-DSA-87 identity key registered on chain (with proof of possession) *(native)* | `D0DA08E2C8…7D015816` | gas 300,723 | [explorer](https://explore.qore.network/tx/D0DA08E2C8CAC4019829103D2D7063BD93F99834311C837286E6E1AE7D015816) |
| 5 | *(superseded by Election.sol)* trustee 1 ML-KEM-1024 encryption key published in the QoreSeal KEM registry (algorithm id 2) *(native)* | `DE8654D700…D5240B1F` | gas 269,695 | [explorer](https://explore.qore.network/tx/DE8654D700BD4B2EE499E14F151405DBDC9000E5E83949D5A405773BD5240B1F) |
| 6 | *(superseded by Election.sol)* relayer funded trustee 1 (0.270000 QOR) so the trustee can register its own keys *(native)* | `078EA11FFD…622C5635` | gas 188,694 | [explorer](https://explore.qore.network/tx/078EA11FFD181BD7E59A9625EBB0E02D51FDD7D49C1E6B729BA3416C622C5635) |
| 7 | *(superseded by Election.sol)* trustee 2 ML-DSA-87 identity key registered on chain (with proof of possession) *(native)* | `C4EADFC535…BDB8DF85` | gas 300,723 | [explorer](https://explore.qore.network/tx/C4EADFC535CB64EB96C292F1DED59AA16942EE923F610342FCB33FC6BDB8DF85) |
| 8 | *(superseded by Election.sol)* trustee 2 ML-KEM-1024 encryption key published in the QoreSeal KEM registry (algorithm id 2) *(native)* | `1CC7849F02…C4D85F1D` | gas 269,695 | [explorer](https://explore.qore.network/tx/1CC7849F02A98D4DA3264C60AF7C2B6B6F1EA705FEB88EC73AB1B800C4D85F1D) |
| 9 | *(superseded by Election.sol)* trustee 3 ML-DSA-87 identity key registered on chain (with proof of possession) *(native)* | `8AB10F925B…38EEC5E8` | gas 300,723 | [explorer](https://explore.qore.network/tx/8AB10F925BB3632A01921F9AE1697DFE855C9086DEFF0568ED706D6338EEC5E8) |
| 10 | *(superseded by Election.sol)* trustee 3 ML-KEM-1024 encryption key published in the QoreSeal KEM registry (algorithm id 2) *(native)* | `1332CCB657…351649B3` | gas 269,695 | [explorer](https://explore.qore.network/tx/1332CCB657DD390A911ECBFFC11FA9549DEAD1B38614EBEB51802342351649B3) |
| 11 | *(superseded by Election.sol)* relayer opened a bounded EVM authorisation window from the native lane (hybrid-signed; 40 txs, 16.200000 QOR cap) — without this the EVM lane refuses every transaction *(native)* | `40CB40D147…B318E020` | gas 188,802 | [explorer](https://explore.qore.network/tx/40CB40D1477083321263D00DC68F39A7D06F2BCEFCC6C45664CA3E7AB318E020) |
| 12 | *(superseded by Election.sol)* Booth contract deployed on EVM chain 9800 at 0x3270076bad2329ea3dcf6a43ac4bd40f4aa2b829 — only ciphertext is ever stored in it *(evm)* | `0x8603e7ec…6c49ec0e` | gas 1,500,000 | [explorer](https://explore.qore.network/tx/E701168A890233249D602E83B1DAFF3B15033593A0E4D0478D8F4F8BF15C084D) |
| 13 | *(superseded by Election.sol)* election 1 created (this run then aborted on a client-side argument bug of mine, so election 1 holds no ballots; the real run is election 2): ML-KEM-1024 election key published on chain, seed Shamir-split 2-of-3, one sealed share per trustee *(evm)* | `0x4f38df7a…05310eef` | gas 1,250,000 | [explorer](https://explore.qore.network/tx/6E579D61E4E47827A403EA1F1D75A83B88DE4A1F16563133353F2E0CD26933EC) |
| 14 | *(superseded by Election.sol)* election 2 created: ML-KEM-1024 election key published on chain, seed Shamir-split 2-of-3, one sealed share per trustee *(evm)* | `0xd8bfb5ed…38cd406e` | gas 1,250,000 | [explorer](https://explore.qore.network/tx/9A805D2862273D5FB2C757153D11E9DCA19004A47DA0D46F0761D4BAD68FB450) |
| 15 | *(superseded by Election.sol)* 5 voters registered, each bound to the keccak256 of their ML-DSA-87 public key *(evm)* | `0x092560e9…7bd159ec` | gas 750,000 | [explorer](https://explore.qore.network/tx/91A5C2225F8979043F3AAEE5C80746D6B2C6453E1CC396BAB386F324EFD94C6C) |
| 16 | *(superseded by Election.sol)* voter 1 cast an ML-KEM-1024 sealed ballot via the relayer; the contract admitted it on the voter's own secp256k1 signature, not the relayer's *(evm)* | `0x4a5e17da…a7f339b8` | gas 1,250,000 | [explorer](https://explore.qore.network/tx/E51180E4EA9FAF1C7E0A4B02187EF4BD650C6E8643E1FA5B79C7304C060639C8) |
| 17 | *(superseded by Election.sol)* a second ballot from voter 1 was REFUSED on chain with AlreadyVoted — one registered voter, one vote, enforced by the contract *(evm)* | `0x62d334b7…c477ed49` | gas 1,250,000 | [explorer](https://explore.qore.network/tx/BBA98D5BAF0ED7C90EA11F5700871FA55165FADFAAEE6C9C4424F1C151838260) |
| 18 | *(superseded by Election.sol)* trustee 1 opened its QoreSeal-sealed share with its ML-KEM-1024 key and revealed it; the contract checked it against the commitment made at creation *(evm)* | `0xbf380cf9…c3b33faf` | gas 500,000 | [explorer](https://explore.qore.network/tx/6BD4A644D6B41175D5F1990466803912AF5C621AAC7308134B64174CE0B847A8) |
| 19 | *(superseded by Election.sol)* trustee 2 opened its QoreSeal-sealed share with its ML-KEM-1024 key and revealed it; the contract checked it against the commitment made at creation *(evm)* | `0x91c32257…faa55831` | gas 500,000 | [explorer](https://explore.qore.network/tx/E55392D749449AF9A2E0E96B2C6EB012092E003A40BA8BD16A60A472D6DC9354) |
| 20 | *(superseded by Election.sol)* trustee 3 also revealed its share (3 of 3, one more than the 2-of-3 threshold needed). Sent with a 260000 gas limit: receipt reported 130000, exactly half the limit, which shows receipt gas on this chain is what was charged, not what executed *(evm)* | `0x7d4742b1…99b8c392` | gas 130,000 | [explorer](https://explore.qore.network/tx/8A8BAFDA0959AC2EA6816D4ABBC8F70D95514E2F397D082E414B3685BD8F4824) |
| 21 | PqcProbe deployed at 0x53a39cf1a1219cb131cf4c60e7f73ab9973679a8 to settle the precompile question from a REAL contract: result differed from the state-override measurement (static 32 B, call 32 B) — see the script output *(evm)* | `0xdf51611d…44314243` | gas 400,000 | [explorer](https://explore.qore.network/tx/0053632BB22D4454D74E5789B152AAA85BA5D5AF398A1E92C5DC4071481B6B44) |
| 22 | Election.sol (Foundry build, solc 0.8.28, via-IR, 7,187 B runtime) deployed on EVM chain 9800 at 0x8a90db2f3f2192f94a1376c2b51f34f0628b1110 through the relayer's EVM authorisation window. On-chain runtime matches the forge artifact exactly outside its 64 immutable bytes (the admin address); admin() = the relayer; getElection(999) reverts NoSuchElection *(evm)* | `0xf9f2fd0f…097387de` | gas 1,604,036 | [explorer](https://explore.qore.network/tx/9D8205BFAD360CF11CA038B2F2B02460DA510F71D9483F594EBEE948B8368956) |
| 23 | *(aborted run)* Election.sol election 1 created by the admin: question, 3 options, a 5-address voter allowlist, 3 trustees each referenced by the keccak256 of their REGISTERED ML-KEM-1024 key, threshold 2, open/close times, the election ML-KEM-1024 public key and 3 QoreSeal-sealed shares *(evm)* | `0xe2ed3bd3…a770dc0e` | gas 771,213 | [explorer](https://explore.qore.network/tx/6C68597EDC68DB73518A63E5C12FD1EE2D63D7CAB931ACF59393122DA171A402) |
| 24 | *(aborted run)* voter 1 cast an ML-KEM-1024 sealed ballot on Election.sol from its own account; the contract stored only keccak256(ciphertext) and emitted the ciphertext in an event. Gas limit 160311 set from a 143135 estimate *(evm)* | `0x7636f6ac…974fbc42` | gas 143,135 | [explorer](https://explore.qore.network/tx/85CCC75B1FB412B995BA5024E50CEB950C03695BD6D6A1A055E54523236E2282) |
| 25 | *(aborted run)* Election.sol election 2 created by the admin: question, 3 options, a 5-address voter allowlist, 3 trustees each referenced by the keccak256 of their REGISTERED ML-KEM-1024 key, threshold 2, open/close times, the election ML-KEM-1024 public key and 3 QoreSeal-sealed shares *(evm)* | `0x7b9539c3…25d326ea` | gas 754,101 | [explorer](https://explore.qore.network/tx/044E9B593313B66EDD8BB50E4D8A58441A20B60B7B0C173CB8471051836EB203) |
| 26 | *(aborted run)* voter 1 cast an ML-KEM-1024 sealed ballot on Election.sol from its own account; the contract stored only keccak256(ciphertext) and emitted the ciphertext in an event. Gas limit 160324 set from a 143147 estimate *(evm)* | `0x7d059c25…9a26eb2b` | gas 143,147 | [explorer](https://explore.qore.network/tx/B8CC67FD1288307B1FDFE6D9167F1CD57ADEE896B0AB68D548934D7E9D9BB75A) |
| 27 | *(aborted run)* Election.sol election 3 created by the admin: question, 3 options, a 5-address voter allowlist, 3 trustees each referenced by the keccak256 of their REGISTERED ML-KEM-1024 key, threshold 2, open/close times, the election ML-KEM-1024 public key and 3 QoreSeal-sealed shares *(evm)* | `0x03cd3541…a173f783` | gas 754,077 | [explorer](https://explore.qore.network/tx/31BB3B1D8A545DB4FF0AC5AEFBACA5457B1F574531084068AA6E52CF9C0BB84C) |
| 28 | *(aborted run)* voter 1 cast an ML-KEM-1024 sealed ballot on Election.sol from its own account; the contract stored only keccak256(ciphertext) and emitted the ciphertext in an event. Gas limit 160297 set from a 143123 estimate *(evm)* | `0x408eaf1a…6e12f057` | gas 143,123 | [explorer](https://explore.qore.network/tx/EA613C3091E09B5E1D1909A19384485450A9704FD4A8880F9DA93E89E3928342) |
| 29 | *(aborted run)* Election.sol election 4 created by the admin: question, 3 options, a 5-address voter allowlist, 3 trustees each referenced by the keccak256 of their REGISTERED ML-KEM-1024 key, threshold 2, open/close times, the election ML-KEM-1024 public key and 3 QoreSeal-sealed shares *(evm)* | `0x2446160e…3b2e786d` | gas 754,041 | [explorer](https://explore.qore.network/tx/CA36498D9645264E76D416ABC4A83EE0CEB4B0430553C4E8CF48C087250ED031) |
| 30 | *(aborted run)* voter 1 cast an ML-KEM-1024 sealed ballot on Election.sol from its own account; the contract stored only keccak256(ciphertext) and emitted the ciphertext in an event. Gas limit 160284 set from a 143111 estimate *(evm)* | `0x8e466350…be2dd8f4` | gas 143,111 | [explorer](https://explore.qore.network/tx/31C7229A5126D85A68228BB009E462299F0FEA239D368A1B49E306EE56B961AA) |
| 31 | Election.sol election 5 created by the admin: question, 3 options, a 5-address voter allowlist, 3 trustees each referenced by the keccak256 of their REGISTERED ML-KEM-1024 key, threshold 2, open/close times, the election ML-KEM-1024 public key and 3 QoreSeal-sealed shares *(evm)* | `0x109be8ec…692c353f` | gas 754,161 | [explorer](https://explore.qore.network/tx/8F6CE5DACB8E14404CC0FCF41BE2C8E7B54868573C29E81A49FA08F8808A6159) |
| 32 | voter 1 cast an ML-KEM-1024 sealed ballot on Election.sol from its own account; the contract stored only keccak256(ciphertext) and emitted the ciphertext in an event. Gas limit 160257 set from a 143087 estimate *(evm)* | `0x0e3a3e8d…b577f908` | gas 143,087 | [explorer](https://explore.qore.network/tx/B9685D0788B0F25CC1351E0238692D7EDAC2790A97FD05AB1277876C06082B85) |
| 33 | a second ballot from voter 1 was REFUSED on chain with AlreadyVoted — one allowlisted voter, one ballot *(evm)* | `0x88742d4f…9474befb` | gas 56,900 | [explorer](https://explore.qore.network/tx/B2CFD1AF39F8050E45D81B05DC34F28A1046F54839506E29B9F974B2472137F0) |
| 34 | a tally submitted before the close was REFUSED on chain with StillOpen — ballots cannot be opened early *(evm)* | `0x596bb3b8…b9e1c58d` | gas 45,000 | [explorer](https://explore.qore.network/tx/32F6693DAC177DE0916DF266EED8BA33E8B8674ABDF6273F980210F3435C3CD5) |
| 35 | trustee 1 submitted its tally for election 5 — one of 2 needed, no result yet *(evm)* | `0x2675d3de…aeb314f0` | gas 77,486 | [explorer](https://explore.qore.network/tx/ED3238F1D8B0369C837E97E628F44DAE7AFD490161555F67D9BDA338009305FA) |
| 36 | trustee 2 submitted its tally for election 5 — the 2nd matching submission, so the result is now FINAL *(evm)* | `0xd20f4294…9022c71b` | gas 199,874 | [explorer](https://explore.qore.network/tx/CCD1CC7062FF1BD43FC81E50B1435068D125607DADB6CAAD95C85BC11ABDEF25) |
| 37 | trustee 3 tried to submit totals contradicting the final result and was REFUSED on chain with TallyMismatch — a dissenting trustee cannot change or dispute a result that k trustees already agreed *(evm)* | `0xc8b85a13…fb57dee2` | gas 55,000 | [explorer](https://explore.qore.network/tx/10C1E9BBF35FAF8C0EE005116B90DBA85D4135EADFD37563573B2D7982A174B6) |
| 38 | relayer opened a fresh EVM authorisation window from the native lane (hybrid-signed) to deploy Election: 20 txs, 8.100000 QOR cap *(native)* | `43C642019E…1720A47F` | gas 188,762 | [explorer](https://explore.qore.network/tx/43C642019EE58E6D264849036617C6A59BDD30C3669817FE16FFC45E1720A47F) |
| 39 | Election.sol deployed on EVM chain 9800 at 0x9c9342a166835214f0f9a0c78eba790cc7340255 through the relayer's EVM authorisation window. Runtime matches the forge artifact byte for byte (8034 B). Real deployment cost 1786892 gas by eth_estimateGas *(evm)* | `0x43fc1320…d537857e` | gas 1,786,892 | [explorer](https://explore.qore.network/tx/F9EE37C2C88C03C02CB7778F78374EC8798BFAF35BB148918771978132A3E186) |
| 40 | Election.sol (with releaseShare) election 1 created: 3 options, 5-address allowlist, 3 trustees referenced by the keccak256 of their REGISTERED ML-KEM-1024 keys, threshold 2 *(evm)* | `0x68c39dad…29759fe0` | gas 818,317 | [explorer](https://explore.qore.network/tx/37E44BDAA914D63B5B49195FE7512B90A15EF043F203069179B8DDE706D9FC9B) |
| 41 | a second ballot from voter 1 was REFUSED on chain with AlreadyVoted *(evm)* | `0xa196d29b…c3e43a81` | gas 56,898 | [explorer](https://explore.qore.network/tx/CD4E7DA82702C6F372A3F39C7A85D34B7A9B444F254CA6A39FF4E6C003CAB0FB) |
| 42 | a tally submitted before the close was REFUSED on chain with StillOpen *(evm)* | `0x256b24a5…795d93f7` | gas 30,000 | [explorer](https://explore.qore.network/tx/5256DCC17907823303C198A8CD3BD8336BC5886F7586DE22D8B54438A006E63E) |
| 43 | trustee 3 released its share to the panel on Election.sol: its own share re-sealed with QoreSeal once per trustee to each trustee's REGISTERED ML-KEM-1024 key, so nothing readable touches the chain. Sent from a process holding only trustee 3's key *(evm)* | `0xe1f5c83a…fba76606` | gas 187,813 | [explorer](https://explore.qore.network/tx/11C7AD448A88498486202C7953AAD37B389BBEC187AD383A9FE668F74FE1E800) |
| 44 | trustee 3 tallied independently in its own process and submitted totals for election 1 *(evm)* | `0x03d99019…107ee8c1` | gas 77,574 | [explorer](https://explore.qore.network/tx/63929DA392D0DDAA236CE701DD069DA0E60C2FF5765C219A002EB3296F818CA0) |
| 45 | trustee 1 tallied independently in its own process and submitted totals for election 1 — this was the 2th matching submission, so the result is FINAL *(evm)* | `0x63689f27…1fa1604b` | gas 199,962 | [explorer](https://explore.qore.network/tx/A250E5D3AEED5AF5B682FA5AB5CC9586F4FA55FFFAE1B3B48D2BA56D36D58690) |
| 46 | trustee 2 tallied independently in its own process and submitted totals for election 1 — this was the 3th matching submission, so the result is FINAL *(evm)* | `0x1c158753…61789dff` | gas 163,200 | [explorer](https://explore.qore.network/tx/5D9AE80AA170597AF446A52D8687E70B5F26A345D9AF03F25FFA49A6C58099EE) |
| 47 | trustee 1 released its share to the panel on Election.sol: its own share re-sealed with QoreSeal once per trustee to each trustee's REGISTERED ML-KEM-1024 key, so nothing readable touches the chain. Sent from a process holding only trustee 1's key *(evm)* | `0x2a9f03c3…17f20965` | gas 187,801 | [explorer](https://explore.qore.network/tx/1DBBA862073B5E70BE2329EC97D3EA938117C05BBD910528F47512D4301F174A) |
| 48 | trustee 2 released its share to the panel on Election.sol: its own share re-sealed with QoreSeal once per trustee to each trustee's REGISTERED ML-KEM-1024 key, so nothing readable touches the chain. Sent from a process holding only trustee 2's key *(evm)* | `0xe90993d4…5f05be4e` | gas 187,801 | [explorer](https://explore.qore.network/tx/108829EAB45042314C77338A74202A07DF84AE4721020E62BDEE255372755A85) |
| 49 | relayer opened a fresh EVM authorisation window from the native lane (hybrid-signed) to deploy Election: 20 txs, 8.100000 QOR cap *(native)* | `17F784E1C0…81E33011` | gas 188,762 | [explorer](https://explore.qore.network/tx/17F784E1C00717F1A450F0F7CFFF2D79D1E7C0D999B9E7843DFB836181E33011) |
| 50 | Election.sol deployed on EVM chain 9800 at 0xb7d52d7934c5c26a9a8fa623ce3669c5def336e2 through the relayer's EVM authorisation window. Runtime matches the forge artifact byte for byte (8435 B). Real deployment cost 1873085 gas by eth_estimateGas *(evm)* | `0x178f268e…1ee25b06` | gas 1,873,085 | [explorer](https://explore.qore.network/tx/B00BD274AFEDA699CF16D9CDA33278A3AC5FFF931BA89A75F3EE81FE3BAABD6B) |
| 51 | Election.sol (with releaseShare) election 1 created: 3 options, 5-address allowlist, 3 trustees referenced by the keccak256 of their REGISTERED ML-KEM-1024 keys, threshold 2 *(evm)* | `0x9bb7170d…65bf2d91` | gas 818,862 | [explorer](https://explore.qore.network/tx/ECDE77C7AE1740BC46F241960DF801C3E025EF8D3737A545D1F400AB0B9FB561) |
| 52 | a second ballot from voter 1 was REFUSED on chain with AlreadyVoted *(evm)* | `0xc8cf6570…544cb0b5` | gas 56,898 | [explorer](https://explore.qore.network/tx/B4ABCB0BDD2A0DA09F27FE54712FA0646C586821286789FA553FE581FAB154FA) |
| 53 | a tally submitted before the close was REFUSED on chain with StillOpen *(evm)* | `0xe0a25cfe…f1f36d79` | gas 30,000 | [explorer](https://explore.qore.network/tx/4BDE7D36F31CB9067FAACD49BEE7B4D6130F53ADC4A274CFA931BAEC54D04833) |
| 54 | trustee 3 released its share to the panel on Election.sol: its own share re-sealed with QoreSeal once per trustee to each trustee's REGISTERED ML-KEM-1024 key, so nothing readable touches the chain. Sent from a process holding only trustee 3's key *(evm)* | `0xe9efd009…4389da2b` | gas 187,814 | [explorer](https://explore.qore.network/tx/D958D417EE01879C7E7750464C5B92275A514A1D98AD27FCBBFB3CC32BBA0E0C) |
| 55 | trustee 1 released its share to the panel on Election.sol: its own share re-sealed with QoreSeal once per trustee to each trustee's REGISTERED ML-KEM-1024 key, so nothing readable touches the chain. Sent from a process holding only trustee 1's key *(evm)* | `0x264bfcdb…77c662bc` | gas 187,814 | [explorer](https://explore.qore.network/tx/1734FE3F02C8868DD5FDB7C7D0E85FE966CC95B8B53B54BB3A4FE51CA2508959) |
| 56 | trustee 2 released its share to the panel on Election.sol: its own share re-sealed with QoreSeal once per trustee to each trustee's REGISTERED ML-KEM-1024 key, so nothing readable touches the chain. Sent from a process holding only trustee 2's key *(evm)* | `0xe8a6eb92…5d310729` | gas 187,814 | [explorer](https://explore.qore.network/tx/B10AD6581313E109DE91DD5FBC4942F8C6DABC858FABE58724F6C17683E0EB27) |
| 57 | trustee 2 tallied independently in its own process and submitted totals for election 1 — this was the 3th matching submission, so the result is FINAL *(evm)* | `0xd2dc475a…160174ef` | gas 163,200 | [explorer](https://explore.qore.network/tx/41F817F5A549EE5461F0BB1EB3189D0818CE3D4F9DFD91A07BA2A0A6650CB9F6) |
| 58 | trustee 1 tallied independently in its own process and submitted totals for election 1 — this was the 3th matching submission, so the result is FINAL *(evm)* | `0x229ea4a6…0f45d1c7` | gas 163,200 | [explorer](https://explore.qore.network/tx/A07AE49FF4AFA196112F42779878BE382A8F9FE18C459FA4804AD21CDB163D21) |
| 59 | trustee 3 tallied independently in its own process and submitted totals for election 1 — this was the 3th matching submission, so the result is FINAL *(evm)* | `0x55200b3e…c9558299` | gas 199,962 | [explorer](https://explore.qore.network/tx/7DC310C7CB99E617D7CF632391EA1AA5C659FF097B654C54A57827C173DB5C01) |
| 60 | demo election 2 opened on Election.sol until 20 Dec 2026, with 30 pre-provisioned single-use invite voters on the allowlist, so a judge can cast a real ML-KEM-1024 sealed ballot in the browser without obtaining testnet QOR *(evm)* | `0x3216c2d2…a4bea860` | gas 1,429,419 | [explorer](https://explore.qore.network/tx/5D5721EF53FE1347F6CA7392A903346E772036BEBF0C6296C53B252696806762) |
| 61 | Election.sol (with releaseShare) election 3 created: 3 options, 5-address allowlist, 3 trustees referenced by the keccak256 of their REGISTERED ML-KEM-1024 keys, threshold 2 *(evm)* | `0xc1095741…ab87877a` | gas 801,750 | [explorer](https://explore.qore.network/tx/5D53737822ED9FCE74D77DA5C89385BDA780BA4C6B78876DD3E5A64B53FB58F2) |
| 62 | a second ballot from voter 1 was REFUSED on chain with AlreadyVoted *(evm)* | `0x10108533…8a0e59a9` | gas 141,321 | [explorer](https://explore.qore.network/tx/572B22410E81119343BFB30DF5FCC7A4B54E12B771E39D37B47D4C052C726E5F) |
| 63 | a tally submitted before the close was REFUSED on chain with StillOpen *(evm)* | `0xbdb95bd5…24b9ed9d` | gas 30,000 | [explorer](https://explore.qore.network/tx/4F00825C342390B17E085E7943A897D7A69419A8378A047249ACBF8D0ECFB10A) |
| 64 | trustee 1 released its share to the panel on Election.sol: its own share re-sealed with QoreSeal once per trustee to each trustee's REGISTERED ML-KEM-1024 key, so nothing readable touches the chain. Sent from a process holding only trustee 1's key *(evm)* | `0xd44c583f…e838b576` | gas 187,850 | [explorer](https://explore.qore.network/tx/D9D6B7785048819B96252A3132674987E0C51D6AAD0FC32ED130EF6CF1A7FD63) |
| 65 | trustee 2 released its share to the panel on Election.sol: its own share re-sealed with QoreSeal once per trustee to each trustee's REGISTERED ML-KEM-1024 key, so nothing readable touches the chain. Sent from a process holding only trustee 2's key *(evm)* | `0xb4ec40e4…38c203ac` | gas 187,886 | [explorer](https://explore.qore.network/tx/F2C59B8FE48EFA7ECCA05187DC9EE7BA29B47382FB32CB1849E60512329EC348) |
| 66 | trustee 3 released its share to the panel on Election.sol: its own share re-sealed with QoreSeal once per trustee to each trustee's REGISTERED ML-KEM-1024 key, so nothing readable touches the chain. Sent from a process holding only trustee 3's key *(evm)* | `0xcfbbe964…ce69a6e2` | gas 187,718 | [explorer](https://explore.qore.network/tx/A90D325B6B1D8AA668EE29AAE366EA4967946542DEF19DB35A5234D380FAEE40) |
| 67 | trustee 1 tallied independently in its own process and submitted totals for election 3 — this was the 2th matching submission, so the result is FINAL *(evm)* | `0x5d01214e…04b5027a` | gas 163,200 | [explorer](https://explore.qore.network/tx/907EB9747AD1980913A3C00ABFEF625FB7221599082201BA4D91B5DF8D826411) |
| 68 | trustee 2 tallied independently in its own process and submitted totals for election 3 — this was the 2th matching submission, so the result is FINAL *(evm)* | `0xb4c7d026…a926cdc6` | gas 199,962 | [explorer](https://explore.qore.network/tx/D432D6E25074CA6949A4919E3CC710C4247D2C2AFB98AE0BB01C31A64F2FD15D) |
| 69 | trustee 3 tallied independently in its own process and submitted totals for election 3 — this was the 3th matching submission, so the result is FINAL *(evm)* | `0x5a327756…6bc8f6f4` | gas 163,200 | [explorer](https://explore.qore.network/tx/F67A35E1D96AE8E709834A6628954ABF2E95396740DDFC772F9C0392806FB1F3) |
| 70 | a ballot cast through the browser Vote path: sealed with ML-KEM-1024 and signed with ML-DSA-87 entirely client-side by src/core/ballot.ts, sent from a pre-provisioned demo identity, 6,387 bytes of ciphertext, inclusion verified against ballotHash() *(evm)* | `0x1b89e560…8b0e4ae6` | gas 257,200 | [explorer](https://explore.qore.network/tx/0709F933953E5656DF07ECF2E61852B96649E5E7042EE39E11C0B55EE2338E1C) |
| 71 | the keeper extended the demo pool from the master mnemonic: it funded invite 30, registered its ML-DSA-87 key, reopened the relayer's expired EVM window, and allowlisted the invite with addVoters while election 2 is open (31 allowlisted, 22 unvoted after). First live run of the extension path *(evm)* | `0x68f335ee…2b649658` | gas 52,634 | [explorer](https://explore.qore.network/tx/86355BEEAF721CF328527506670DDB3F8D15E3924AB5C9A13B95438D35C40F47) |
| 72 | "Mock Governorship Election (demo)" opened as election 4 on Election.sol until 20 Dec 2026: 4 fictional candidates, 31 pre-registered demo invites on the allowlist, sealed to the same 3 trustees at 2 of 3. Replaces election 2 as the live demo *(evm)* | `0x9944fcd4…94b0c660` | gas 1,569,743 | [explorer](https://explore.qore.network/tx/062C501A6E21EAFAB42441571D5285B8F869F47DD47A06E06DCCA81DCB8BD761) |
| 73 | "Mock Ward Councillor Election (test)" created as election 5: 3 fictional candidates, 5 labelled TEST voters, open 30 minutes, 3 trustees by their REGISTERED ML-KEM-1024 keys, threshold 2 *(evm)* | `0x3039a843…8b0204d2` | gas 892,421 | [explorer](https://explore.qore.network/tx/8B75D44CE071C22268157329CF45233D225CA23CCC1364A82FB8E3F12943A751) |
| 74 | election 5 (mock ward): a second ballot from test voter 1 was REFUSED on chain with AlreadyVoted *(evm)* | `0xf2cf52dd…4ec54cf6` | gas 141,882 | [explorer](https://explore.qore.network/tx/C4C94CE3723ADABB5AAB6C924DB95E9113D78BD42F983D48150376D4D95A45B1) |
| 75 | election 5 (mock ward): a tally submitted before the close was REFUSED on chain with StillOpen *(evm)* | `0x91bf7169…a1d6d957` | gas 30,000 | [explorer](https://explore.qore.network/tx/52AE2CED6F80B6DE6E5329C9E8B4DFF4256202EDC998CDAF5A5E63AFDAE8EDDE) |
| 76 | trustee 3 released its share for election 5 to the panel on Election.sol: its own share re-sealed with QoreSeal once per trustee to each trustee's REGISTERED ML-KEM-1024 key, so nothing readable touches the chain. Sent from a process holding only trustee 3's key *(evm)* | `0x00ae72e6…eaee03b4` | gas 187,826 | [explorer](https://explore.qore.network/tx/1AC56597A75ECFDFD956881FB51F4720DD5F6B110B6E9E2F753295D6FFD5CCCE) |
| 77 | trustee 1 released its share for election 5 to the panel on Election.sol: its own share re-sealed with QoreSeal once per trustee to each trustee's REGISTERED ML-KEM-1024 key, so nothing readable touches the chain. Sent from a process holding only trustee 1's key *(evm)* | `0xf50b7331…bbbb0573` | gas 187,862 | [explorer](https://explore.qore.network/tx/312C27A5668AD513B6442E020A82C22E57B6D93B18AD75D9E2C734C7CEC87757) |
| 78 | trustee 2 released its share for election 5 to the panel on Election.sol: its own share re-sealed with QoreSeal once per trustee to each trustee's REGISTERED ML-KEM-1024 key, so nothing readable touches the chain. Sent from a process holding only trustee 2's key *(evm)* | `0xafe25f11…c296620e` | gas 187,790 | [explorer](https://explore.qore.network/tx/592EAE57D5C05D826D743384CA75703459CE434EDF029EEB4F16F60493DA05EB) |
| 79 | trustee 1 tallied independently in its own process and submitted totals for election 5 — matching submission 2 of the 2 needed, so this made the result FINAL *(evm)* | `0xc63e71fe…db8e2521` | gas 199,962 | [explorer](https://explore.qore.network/tx/9E45410229082CAC79952154207740F224F3CDD772FB6D1AEFF50F7A8810395F) |
| 80 | trustee 3 tallied independently in its own process and submitted totals for election 5 — matching submission 1; it agrees with the final result (2 needed). It landed in the same block as row 79, just ahead of it *(evm)* | `0x5e986c31…1d7307c2` | gas 163,200 | [explorer](https://explore.qore.network/tx/8FE8130333C8E1720AA49479B1CFA288F882A6BD83247FFB39DE604A44AF8C20) |
| 81 | trustee 2 tallied independently in its own process and submitted totals for election 5 — it agrees with the already-final result (3 matching submissions, 2 needed) *(evm)* | `0x5763a404…65b281fc` | gas 163,200 | [explorer](https://explore.qore.network/tx/8F35552225C2412A9AAA0B0DBAD393C9B814506026EB6894619F7B8A43B4B3DE) |

## Gas: what is actually consumed

The EVM lane charges **`max(real execution gas, gasLimit / 2)`** — a
50%-of-limit floor, not a flat halving. Row 20 (`revealShare` at a deliberately
tight 260,000 limit → 130,000 charged, against 103,123 real) shows the floor
winning; row 22 (deploy Election, 1,604,036 real against a 3,000,000 limit →
1,604,036 charged) shows real gas winning because it exceeded the floor.

So a generous gas limit is not free on this chain. Honest figures come from
`eth_estimateGas`:

| Operation | Real execution gas | Notes |
|---|---|---|
| deploy Booth | 1,485,018 | 6,632-byte runtime |
| deploy Election | 1,604,036 | 7,187-byte runtime, Foundry build |
| `createElection` (Booth) | 508,218 | 3 sealed shares + key blob in events |
| `registerVoters` (5 voters) | 160,056 | ~32,000 per voter |
| `castBallot` | 384,440 | **9,031 bytes of calldata** per ballot |
| `revealShare` | 103,123 | |

A ballot's 9,031 bytes are the ML-KEM-1024 envelope (1,747), the ML-DSA-87
public key (2,592), the ML-DSA-87 signature (4,627) and the secp256k1
signature (65).

## Contract verification: not possible on this explorer

`explore.qore.network` exposes no verification API — Blockscout v2,
Etherscan-style and `/api/v1/verify` endpoints all return 404, the address page
has no verification UI, and Sourcify does not list chain 9800. Probed
2026-11-26; details in docs/VERIFIED-FACTS.md.

Instead, `Election` is reproducible and its deployment is checked:

- `solc 0.8.28`, `via_ir = true`, optimizer 200 runs, `evm_version = paris`
  (pinned in `foundry.toml`)
- the deployed runtime matches the forge artifact exactly outside the 64 bytes
  Solidity patches for `address public immutable admin`
- `admin()` returns the relayer; `getElection(999)` reverts `NoSuchElection`

## The election that ran: Election.sol, election 5

Contract `0x8a90db2f3f2192f94a1376c2b51f34f0628b1110` on EVM chain 9800.
2 of 3 trustees, 5 allowlisted voters, 3 options. Rows 31-37.

```
hedgehog    3  ###
badger      1  #
otter       1  #
agreements  2 of 2 required
countedBallotIdsHash 0x561b87cfd23e0d80187f852882963ae53546603503ea698e26690e46fdf86dbb
```

Every step is a transaction in the table above:

- each of the 5 voters cast their OWN ballot (Election.sol takes the voter
  from `msg.sender`), so each needed funding, a registered ML-DSA-87 key and
  a live EVM authorisation window first
- a second ballot from voter 1 was refused with **AlreadyVoted** (row 33)
- a tally submitted before the close was refused with **StillOpen** (row 34)
- trustee 1 submitted: 1 of 2, no result (row 35)
- trustee 2 submitted matching totals: result **FINAL** (row 36)
- trustee 3 submitted a deliberately wrong total and was refused with
  **TallyMismatch** (row 37) — a dissenter cannot change or dispute a result
  that k trustees already agreed
- all 5 voters verified inclusion with `ballotHash(electionId, ballotId)`

The trustees decrypted off chain: each opened its own QoreSeal-sealed share
with its ML-KEM-1024 key, 2 shares rebuilt the election key, and the ballots
were counted locally. **No share and no election key ever went on chain.**

Elections 1-4 on this contract are abandoned attempts from earlier runs of the
same script (rows 23-30). They hold a ballot each and were never tallied. They
are left on chain and marked rather than hidden.

## Election 1 on the previous deployment: three separate trustee processes

Contract `0x9c9342a166835214f0f9a0c78eba790cc7340255` — the first deployment
with `releaseShare`, since replaced by `0xb7d5…` (next section). Rows 38-48.

```
hedgehog    3  ###
badger      1  #
otter       1  #
agreeing trustees 3 (threshold 2), shares released 3 of 3
countedBallotIdsHash 0x561b87cfd23e0d80187f852882963ae53546603503ea698e26690e46fdf86dbb
```

What is different from election 5: the trustees ran as **three separate OS
processes**, each spawned with `BOOTH_ONLY_TRUSTEE=<i>` so `loadEnv` strips
every other secret. No process in the run held more than one trustee key.

Each trustee independently:

1. opened its OWN sealed share with its own ML-KEM-1024 key and checked it
   against the commitment the contract fixed at creation;
2. re-sealed that share once per trustee to each trustee's **registered**
   ML-KEM-1024 key and published the envelopes via `releaseShare`
   (rows 43, 47, 48) — every entry ciphertext, nothing readable on chain;
3. collected the shares released to it, rejecting any whose plaintext did not
   match its on-chain commitment;
4. recombined the seed, confirmed the rebuilt key matched the chain's
   `electionKeyHash`, decrypted the ballots and submitted totals
   (rows 44, 45, 46).

All three computed identical totals without ever sharing a key.
Row 41 is the refused double vote (`AlreadyVoted`); row 42 the refused early
tally (`StillOpen`).

**The limit this does not remove:** any trustee that collects k shares can
open every ballot, and the ballot events carry the voter's address, so it can
see who voted what. `releaseShare` removes the *public* exposure that Booth v1
had; it does not remove trustee power.

### A row that had to be recovered

Rows 47 and 48 were written after the fact. The three trustee processes each
appended to this file at once and `recordProof` was read-modify-write, so two
real `releaseShare` rows were lost. They were recovered by re-reading the
`ShareReleased` events from the chain, and the writer now takes a lock. The
transactions were always on chain; only the bookkeeping failed.

## The current contract: `0xb7d52d7934c5c26a9a8fa623ce3669c5def336e2`

Deployed in row 50 (runtime matches the forge artifact byte for byte, 8,435 B).
Everything the README cites as current lives here.

| Election | What | Rows |
|---|---|---|
| 1 | three-process trustee tally, 5 of 5 counted: hedgehog 3, badger 1, otter 1 | 51-59 |
| 2 | former live demo (animal question), superseded by election 4 on 2026-11-29; still open until 20 Dec, no longer kept votable | 60, 70 |
| 4 | **live demo**: *Mock Governorship Election (demo)*, 4 fictional candidates, 31 single-use invite voters, open until 20 Dec 2026 | 72 |
| 5 | **the finished test election shown on Results**: *Mock Ward Councillor Election (test)*, 3 fictional candidates, 5 labelled test voters, 30 minutes, the same three-process trustee count as election 3: Amina Kwarbai 3, Obinna Nwaokolo 1, Titilayo Adeoti 1 | 73-81 |
| 3 | **our first test election** (formerly "the proof election"): ballots carry an ML-DSA-87 signature sealed inside the envelope, verified at tally against the PQC registry; three separate trustee processes, each reporting *counted 5 of 5, no ballots rejected*: hedgehog 3, badger 1, otter 1 | 61-69 |

Election 2 here is **not** Booth.sol election 2 (rows 14-20, contract
`0x3270…`), whose shares were published and whose ballots are permanently
readable. Same number, different contract.

## Corrections

Rows are never renumbered, because the README cites them. Where a row's wording
turned out to be wrong, the correction is recorded here, checked against the
chain on 2026-11-27.

**Which tally submission finalized (rows 57-59 and 67-69).** All three trustee
processes submitted within a block or two of each other, and `recordProof` read
`resultStatus` only after the later submissions had landed. So the "Nth
matching submission, FINAL" wording in those rows is wrong. From the receipts:

| Row | Trustee | Block | Tx index | Order | Emitted `ResultFinalized` |
|---|---|---|---|---|---|
| 58 | 1 | 10,808,470 | 0 | 1st | no |
| 59 | 3 | 10,808,470 | 1 | 2nd: **this one finalized** election 1 | yes |
| 57 | 2 | 10,808,470 | 2 | 3rd, matching, after the result was final | no |
| 67 | 1 | 10,810,463 | 0 | 1st | no |
| 68 | 2 | 10,810,463 | 1 | 2nd: **this one finalized** election 3 | yes |
| 69 | 3 | 10,810,466 | 0 | 3rd, matching, after the result was final | no |

All six carry identical totals `[3, 1, 1]` and the same counted-ballot hash.

**The trustee key registrations are not superseded (rows 4, 5, 7, 8, 9, 10).**
They are marked *superseded* because they were first made for Booth.sol, but
the registry entries are still the ones in use: each trustee's `trusteeKeyRef`
in elections 1, 2 and 3 on `0xb7d5…` equals the keccak256 of the ML-KEM-1024 key
the registry holds today, and the registration transactions (rows 5, 8, 10)
carry those exact keys. Likewise rows 4, 7 and 9 carry the ML-DSA-87 keys the
PQC registry still holds for each trustee, which are the keys their recipient
cards are verified against.

## Gas limits: two floors, not one

Setting a tight gas limit matters here because the charge is
`max(real gas, gasLimit / 2)`. But the limit cannot go arbitrarily low: this
chain also enforces the **EIP-7623 calldata floor**, and refuses to broadcast
below it:

```
insufficient gas for floor data gas cost: gas 90000, minimum needed 91830
```

That was a real failure during this run: a 90,000 limit on the double-vote
attempt was below the floor for its ~1.7 KB ciphertext. So every limit is now
`max(estimate x 1.12, calldataFloor x 1.02)` where the floor is
`21000 + 10 x tokens` (a zero byte is 1 token, a non-zero byte is 4).

For a ballot the floor, not the execution estimate, is what sets the price.

## Off-chain verifications

Checks that are not transactions but are part of the proof chain.

| What | Result | How |
|---|---|---|
| PQC precompile `0x…0A01` verifies a real ML-DSA-87 signature | valid → `true`, one flipped bit → `false` | `eth_call` against the live testnet, 2026-11-25. See docs/VERIFIED-FACTS.md |
| EVM chain id is 9800 | `eth_chainId` → `0x2648` | live EVM RPC, 2026-11-25 |
| Native chain id is `qorechain-diana` | `node_info.network` | live REST, 2026-11-25 |
| **Correction:** the PQC precompile IS callable from a deployed contract | valid ML-DSA-87 → `true`, one flipped bit → `false`, via CALL and STATICCALL, ~290,438 gas | deployed `PqcProbe` at `0x53a39cf1…973679a8`, 2026-11-26. An earlier state-override measurement said otherwise and was wrong — see docs/VERIFIED-FACTS.md |
| Deployed Booth bytecode is the code in this repo | 6,579 bytes of executable code identical; only the 51-byte CBOR metadata differs (comments were edited after deployment) | `eth_getCode` vs a fresh compile, 2026-11-26 |
| Published site drives end to end in a real browser | 42 checks pass at 1440x900 and 390x844, 0 failures: Results lands first with totals and 7 resolving explorer links, a real ballot is sealed and cast with the inclusion check passing, a second attempt is handled, Q-Day breaks all 10 classical ballots and holds all 10 Booth ones, no console errors, no failed requests | `node scripts/check-site.mjs` in system Chrome 158 against https://muha-law.github.io/Sealed-Booth/, 2026-11-26 |
| The published `pool.json` and JS bundle carry no master secret | no mnemonic, no 12-word phrase; the only 64-hex literals in the bundle are viem's contract bytecode and secp256k1 curve constants | fetched from the live site and scanned against `.env`, 2026-11-26 |
| The public keeper run log leaks nothing | secrets masked as `***`; no mnemonic, no private key in 43 KB of log | `gh run view --log`, 2026-11-26 |
| Both explorer hash forms resolve | `/tx/<native UPPERCASE>` → 200, `/tx/0x<evm>` → 200 | spot-checked against real Booth transactions |
