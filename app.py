import argparse
import logging
import os
import threading
from flask import Flask, render_template, jsonify
import pose_camera


logging.basicConfig(level=logging.INFO, format='[%(levelname)s] %(message)s')

app = Flask(__name__)


@app.route('/')
def index():
	return render_template('index.html')


@app.route('/data')
def data():
	# return full-body pose landmarks when available
	try:
		return jsonify(pose_camera.pose_landmarks)
	except Exception:
		return jsonify({'landmarks': []})


def start_camera_thread():
	try:
		t = threading.Thread(target=pose_camera.run_camera, daemon=True)
		t.start()
		logging.info('Camera thread started')
	except Exception:
		logging.exception('Failed to start camera thread')


if __name__ == '__main__':
	parser = argparse.ArgumentParser()
	parser.add_argument('--no-camera', action='store_true', help='Do not start camera thread')
	parser.add_argument('--host', default=os.environ.get('FLASK_HOST', '127.0.0.1'))
	parser.add_argument('--port', type=int, default=int(os.environ.get('FLASK_PORT', 5000)))
	args = parser.parse_args()

	if not (args.no_camera or os.environ.get('NO_CAMERA') == '1'):
		start_camera_thread()
	else:
		logging.info('Camera thread disabled (NO_CAMERA or --no-camera)')

	logging.info('Starting Flask on %s:%s', args.host, args.port)
	app.run(host=args.host, port=args.port, debug=True, use_reloader=False)