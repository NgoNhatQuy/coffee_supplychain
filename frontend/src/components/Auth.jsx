import { useState } from 'react';
import { Alert, Button, Card, Form } from 'react-bootstrap';
import '../Style/Auth.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const Auth = () => {
	const [activeTab, setActiveTab] = useState('login');
	const [loading, setLoading] = useState(false);
	const [forgotLoading, setForgotLoading] = useState(false);
	const [showForgot, setShowForgot] = useState(false);
	const [forgotEmail, setForgotEmail] = useState('');
	const [message, setMessage] = useState({ type: '', text: '' });

	const [loginForm, setLoginForm] = useState({
		email: '',
		password: '',
	});

	const [registerForm, setRegisterForm] = useState({
		fullName: '',
		email: '',
		password: '',
		phone: '',
	});

	const onLoginChange = (event) => {
		const { name, value } = event.target;
		setLoginForm((prev) => ({ ...prev, [name]: value }));
	};

	const onRegisterChange = (event) => {
		const { name, value } = event.target;
		setRegisterForm((prev) => ({ ...prev, [name]: value }));
	};

	const handleLogin = async (event) => {
		event.preventDefault();
		setMessage({ type: '', text: '' });
		setLoading(true);

		try {
			const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(loginForm),
			});

			const result = await response.json();

			if (!response.ok) {
				throw new Error(result?.message || 'Dang nhap that bai');
			}

			const accessToken = result?.data?.accessToken;
			if (accessToken) {
				localStorage.setItem('accessToken', accessToken);
			}

			setMessage({ type: 'success', text: result?.message || 'Dang nhap thanh cong' });
		} catch (error) {
			setMessage({ type: 'danger', text: error.message });
		} finally {
			setLoading(false);
		}
	};

	const handleRegister = async (event) => {
		event.preventDefault();
		setMessage({ type: '', text: '' });
		setLoading(true);

		try {
			const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(registerForm),
			});

			const result = await response.json();

			if (!response.ok) {
				throw new Error(result?.message || 'Dang ky that bai');
			}

			setMessage({ type: 'success', text: result?.message || 'Dang ky thanh cong' });
			setActiveTab('login');
		} catch (error) {
			setMessage({ type: 'danger', text: error.message });
		} finally {
			setLoading(false);
		}
	};

	const handleForgotPassword = async (event) => {
		event.preventDefault();
		setMessage({ type: '', text: '' });
		setForgotLoading(true);

		try {
			const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email: forgotEmail }),
			});

			const result = await response.json();

			if (!response.ok) {
				throw new Error(result?.message || 'Gui yeu cau quen mat khau that bai');
			}

			setMessage({ type: 'success', text: result?.message || 'Vui long kiem tra email de dat lai mat khau' });
			setForgotEmail('');
			setShowForgot(false);
		} catch (error) {
			setMessage({ type: 'danger', text: error.message });
		} finally {
			setForgotLoading(false);
		}
	};

	return (
		<section id="auth" className="auth-wrapper">
			<Card className="auth-card">
				<Card.Body className="auth-layout p-0">
					<div className="auth-form-side p-4 p-lg-5">
						<div className="auth-switch mb-4">
							<Button
								type="button"
								className={`auth-tab ${activeTab === 'login' ? 'active' : ''}`}
								onClick={() => setActiveTab('login')}
								disabled={loading || forgotLoading}
							>
								Login
							</Button>
							<Button
								type="button"
								className={`auth-tab ${activeTab === 'register' ? 'active' : ''}`}
								onClick={() => setActiveTab('register')}
								disabled={loading || forgotLoading}
							>
								Register
							</Button>
						</div>

						{message.text && <Alert variant={message.type} className="py-2">{message.text}</Alert>}

						<div
							key={activeTab}
							className={`auth-pane ${activeTab === 'login' ? 'slide-from-left' : 'slide-from-right'}`}
						>
						{activeTab === 'login' ? (
							<>
								<Form onSubmit={handleLogin}>
									<Form.Group className="mb-3" controlId="loginEmail">
										<Form.Label>Email</Form.Label>
										<Form.Control
											type="email"
											name="email"
											value={loginForm.email}
											onChange={onLoginChange}
											placeholder="you@example.com"
											required
										/>
									</Form.Group>

									<Form.Group className="mb-3" controlId="loginPassword">
										<Form.Label>Password</Form.Label>
										<Form.Control
											type="password"
											name="password"
											value={loginForm.password}
											onChange={onLoginChange}
											placeholder="Nhap mat khau"
											required
										/>
									</Form.Group>

									<div className="forgot-wrap mb-4">
										<button
											type="button"
											className="forgot-btn"
											onClick={() => setShowForgot((prev) => !prev)}
											disabled={loading || forgotLoading}
										>
											Quen mat khau?
										</button>
									</div>

									<Button type="submit" className="auth-submit" disabled={loading || forgotLoading}>
										{loading ? 'Dang xu ly...' : 'Dang nhap'}
									</Button>
								</Form>

								{showForgot && (
									<Form onSubmit={handleForgotPassword} className="forgot-form mt-3">
										<Form.Group controlId="forgotEmail">
											<Form.Label>Email de nhan link reset</Form.Label>
											<Form.Control
												type="email"
												value={forgotEmail}
												onChange={(event) => setForgotEmail(event.target.value)}
												placeholder="you@example.com"
												required
											/>
										</Form.Group>
										<Button
											type="submit"
											className="forgot-submit mt-3"
											disabled={forgotLoading || loading}
										>
											{forgotLoading ? 'Dang gui...' : 'Gui link dat lai mat khau'}
										</Button>
									</Form>
								)}
							</>
						) : (
							<Form onSubmit={handleRegister}>
								<Form.Group className="mb-3" controlId="registerFullName">
									<Form.Label>Full Name</Form.Label>
									<Form.Control
										type="text"
										name="fullName"
										value={registerForm.fullName}
										onChange={onRegisterChange}
										placeholder="Nguyen Van A"
										required
									/>
								</Form.Group>

								<Form.Group className="mb-3" controlId="registerEmail">
									<Form.Label>Email</Form.Label>
									<Form.Control
										type="email"
										name="email"
										value={registerForm.email}
										onChange={onRegisterChange}
										placeholder="you@example.com"
										required
									/>
								</Form.Group>

								<Form.Group className="mb-3" controlId="registerPassword">
									<Form.Label>Password</Form.Label>
									<Form.Control
										type="password"
										name="password"
										value={registerForm.password}
										onChange={onRegisterChange}
										placeholder="It nhat 8 ky tu"
										minLength={8}
										required
									/>
								</Form.Group>

								<Form.Group className="mb-4" controlId="registerPhone">
									<Form.Label>Phone</Form.Label>
									<Form.Control
										type="text"
										name="phone"
										value={registerForm.phone}
										onChange={onRegisterChange}
										placeholder="10-11 so"
										pattern="^[0-9]{10,11}$"
										required
									/>
								</Form.Group>

								<Button type="submit" className="auth-submit" disabled={loading || forgotLoading}>
									{loading ? 'Dang xu ly...' : 'Dang ky'}
								</Button>
							</Form>
						)}
						</div>
					</div>

					<aside className="auth-brand-side">
						<img src="/ToanCoffeeShop.png" alt="Team logo" className="auth-brand-logo" />
						<h3 className="auth-brand-title">ToanCoffeeShop</h3>
						<p className="auth-brand-subtitle">Hương vị của bạn là tấm lòng của chúng tôi.</p>
					</aside>
				</Card.Body>
			</Card>
		</section>
	);
};

export default Auth;
