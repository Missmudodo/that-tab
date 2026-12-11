import unittest
from unittest.mock import patch
import server


class Tests(unittest.TestCase):
    def test_collection(self):
        self.assertEqual(len(set(server.IDS)), 6)
        self.assertEqual(len({t['path'] for t in server.TABS}), 6)

    def test_reject_unknown(self):
        for ids in (['unlisted'], ['garden', 'garden'], 'carbon', [None]):
            with self.assertRaises(ValueError):
                server.validate(dict(ids=ids, actions=['open'], question=''))

    def test_reject_invalid_actions(self):
        for actions in ([], ['navigate'], ['note', 'note']):
            with self.assertRaises(ValueError):
                server.validate(dict(ids=['garden'], actions=actions, question=''))

    def test_model_context(self):
        with patch('server.build_opener') as opener:
            import io
            import json
            expected = dict(ids=['garden'], actions=['open', 'note'], question='')
            client = opener.return_value
            client.open.return_value = io.BytesIO(json.dumps(
                dict(message=dict(content=json.dumps(expected)))).encode())
            self.assertEqual(server.decide(dict(text='Yeah. Why did I save it?',
                                                pending=['garden'], current='moon')), expected)
            req = client.open.call_args.args[0]
            self.assertTrue(req.full_url.startswith('http://127.0.0.1:11434/'))
            self.assertNotIn(b'opening credits', req.data)
            self.assertIn(b'pending', req.data)

    def test_wav_in_memory(self):
        def synth(text, f):
            f.setparams((1, 2, 16000, 0, 'NONE', ''))
            f.writeframes(bytes(320))
        with patch('server.speaker') as voice:
            voice.return_value.synthesize_wav.side_effect = synth
            self.assertEqual(server.speak('Hello')[:4], b'RIFF')


if __name__ == '__main__':
    unittest.main()
